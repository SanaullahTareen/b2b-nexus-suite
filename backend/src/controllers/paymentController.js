const Payment = require('../models/Payment');
const Order = require('../models/Order');
const CreditLimit = require('../models/CreditLimit');
const Invoice = require('../models/Invoice');

// Initialize Stripe only if API key is provided
const stripe = process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY !== 'sk_test_YOUR_STRIPE_SECRET_KEY'
    ? require('stripe')(process.env.STRIPE_SECRET_KEY)
    : null;

// @desc    Create payment intent (Stripe)
// @route   POST /api/payments/create-intent
// @access  Private
const createPaymentIntent = async (req, res) => {
    try {
        if (!stripe) {
            return res.status(503).json({
                message: 'Stripe payment gateway is not configured. Please set STRIPE_SECRET_KEY in environment variables.'
            });
        }

        const { orderId, amount, currency, paymentMethod } = req.body;

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Calculate tax
        const taxRate = 0.10; // 10% tax (configurable)
        const taxAmount = amount * taxRate;
        const totalAmount = amount + taxAmount;

        if (paymentMethod === 'stripe') {
            const paymentIntent = await stripe.paymentIntents.create({
                amount: Math.round(totalAmount * 100), // Stripe expects cents
                currency: currency || 'usd',
                metadata: {
                    orderId: orderId,
                    userId: req.user.id,
                },
            });

            const payment = await Payment.create({
                order: orderId,
                user: req.user.id,
                amount: amount,
                currency: currency || 'USD',
                paymentMethod: 'stripe',
                taxAmount: taxAmount,
                taxRate: taxRate,
                taxType: 'GST',
                transactionId: paymentIntent.id,
                status: 'pending',
            });

            res.json({
                clientSecret: paymentIntent.client_secret,
                paymentId: payment._id,
            });
        } else {
            res.status(400).json({ message: 'Invalid payment method' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Confirm payment
// @route   POST /api/payments/:id/confirm
// @access  Private
const confirmPayment = async (req, res) => {
    try {
        const payment = await Payment.findById(req.params.id);
        if (!payment) {
            return res.status(404).json({ message: 'Payment not found' });
        }

        payment.status = 'completed';
        payment.paymentDate = new Date();
        await payment.save();

        // Update order payment status
        const order = await Order.findById(payment.order);
        if (order) {
            order.paymentStatus = 'paid';
            await order.save();
        }

        // Generate invoice
        const invoice = await Invoice.create({
            order: payment.order,
            payment: payment._id,
            vendor: order.vendor,
            buyer: order.customer,
            items: order.items.map(item => ({
                product: item.product,
                name: item.name,
                quantity: item.quantity,
                unitPrice: item.priceAtPurchase,
                totalPrice: item.priceAtPurchase * item.quantity,
                taxAmount: (item.priceAtPurchase * item.quantity) * payment.taxRate,
            })),
            subtotal: payment.amount,
            taxAmount: payment.taxAmount,
            taxRate: payment.taxRate,
            totalAmount: payment.amount + payment.taxAmount,
            currency: payment.currency,
            paymentTerms: payment.paymentTerms,
        });

        res.json({ payment, invoice });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get payment history
// @route   GET /api/payments/history
// @access  Private
const getPaymentHistory = async (req, res) => {
    try {
        const payments = await Payment.find({ user: req.user.id })
            .populate('order')
            .sort({ createdAt: -1 });

        res.json(payments);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Check credit limit
// @route   GET /api/payments/credit-limit
// @access  Private
const getCreditLimit = async (req, res) => {
    try {
        let creditLimit = await CreditLimit.findOne({ buyer: req.user.id });

        if (!creditLimit) {
            creditLimit = await CreditLimit.create({
                buyer: req.user.id,
                totalLimit: 10000,
                availableCredit: 10000,
            });
        }

        res.json(creditLimit);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Process COD payment
// @route   POST /api/payments/cod
// @access  Private
const processCODPayment = async (req, res) => {
    try {
        const { orderId } = req.body;

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        const payment = await Payment.create({
            order: orderId,
            user: req.user.id,
            amount: order.totalAmount,
            paymentMethod: 'cod',
            paymentTerms: 'cod',
            status: 'pending',
        });

        order.paymentStatus = 'pending';
        await order.save();

        res.json({ payment });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Process payment with terms (Net 30/60)
// @route   POST /api/payments/terms
// @access  Private
const processPaymentWithTerms = async (req, res) => {
    try {
        const { orderId, paymentTerms } = req.body;

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Check credit limit
        const creditLimit = await CreditLimit.findOne({ buyer: req.user.id });
        if (!creditLimit || creditLimit.availableCredit < order.totalAmount) {
            return res.status(400).json({ message: 'Insufficient credit limit' });
        }

        // Calculate due date
        const dueDate = new Date();
        if (paymentTerms === 'net_30') {
            dueDate.setDate(dueDate.getDate() + 30);
        } else if (paymentTerms === 'net_60') {
            dueDate.setDate(dueDate.getDate() + 60);
        } else if (paymentTerms === 'net_90') {
            dueDate.setDate(dueDate.getDate() + 90);
        }

        const payment = await Payment.create({
            order: orderId,
            user: req.user.id,
            amount: order.totalAmount,
            paymentMethod: 'bank_transfer',
            paymentTerms: paymentTerms,
            dueDate: dueDate,
            status: 'pending',
        });

        // Update credit limit
        creditLimit.usedCredit += order.totalAmount;
        creditLimit.availableCredit -= order.totalAmount;
        creditLimit.creditHistory.push({
            amount: order.totalAmount,
            type: 'used',
            orderId: orderId,
            notes: `Payment terms: ${paymentTerms}`,
        });
        await creditLimit.save();

        order.paymentStatus = 'pending';
        await order.save();

        res.json({ payment, creditLimit });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    createPaymentIntent,
    confirmPayment,
    getPaymentHistory,
    getCreditLimit,
    processCODPayment,
    processPaymentWithTerms,
};
