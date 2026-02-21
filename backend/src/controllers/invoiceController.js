const { Invoice, CreditNote } = require('../models/Invoice');
const Order = require('../models/Order');
const taxService = require('../utils/taxService');

// Get all invoices
exports.getInvoices = async (req, res) => {
    try {
        const { status, startDate, endDate, overdue } = req.query;
        const query = {};

        // Build query
        if (req.user.role === 'vendor') {
            query.seller = req.user.userId;
        } else if (req.user.role === 'customer') {
            query.buyer = req.user.userId;
        }

        if (status) {
            query.status = status;
        }

        if (startDate || endDate) {
            query.issueDate = {};
            if (startDate) query.issueDate.$gte = new Date(startDate);
            if (endDate) query.issueDate.$lte = new Date(endDate);
        }

        if (overdue === 'true') {
            query.dueDate = { $lt: new Date() };
            query.status = { $nin: ['paid', 'cancelled'] };
        }

        const invoices = await Invoice.find(query)
            .populate('order', 'orderNumber')
            .populate('seller', 'name email')
            .populate('buyer', 'name email')
            .sort('-issueDate');

        res.json(invoices);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch invoices', error: error.message });
    }
};

// Get single invoice
exports.getInvoice = async (req, res) => {
    try {
        const invoice = await Invoice.findById(req.params.id)
            .populate('order')
            .populate('seller', 'name email businessInfo')
            .populate('buyer', 'name email businessInfo')
            .populate('items.product', 'name sku')
            .populate('creditNotes');

        if (!invoice) {
            return res.status(404).json({ message: 'Invoice not found' });
        }

        // Authorization check
        if (req.user.role !== 'admin' &&
            invoice.seller.toString() !== req.user.userId &&
            invoice.buyer.toString() !== req.user.userId) {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.json(invoice);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch invoice', error: error.message });
    }
};

// Generate invoice from order
exports.generateInvoice = async (req, res) => {
    try {
        const order = await Order.findById(req.body.orderId)
            .populate('vendor')
            .populate('customer')
            .populate('items.product');

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Authorization check
        if (req.user.role === 'vendor' && order.vendor._id.toString() !== req.user.userId) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Check if invoice already exists
        const existingInvoice = await Invoice.findOne({ order: order._id });
        if (existingInvoice) {
            return res.status(400).json({ message: 'Invoice already exists for this order' });
        }

        // Prepare invoice items
        const items = order.items.map(item => {
            const taxCalculation = taxService.calculateTax({
                sellerCountry: order.vendor.businessInfo?.country,
                sellerState: order.vendor.businessInfo?.state,
                buyerCountry: order.customer.businessInfo?.country,
                buyerState: order.customer.businessInfo?.state,
                amount: item.price * item.quantity,
                productCategory: item.product.category,
                isTaxExempt: order.customer.taxExempt
            });

            return {
                product: item.product._id,
                description: item.product.name,
                quantity: item.quantity,
                unitPrice: item.price,
                discount: 0,
                taxRate: taxCalculation.taxRate,
                taxAmount: taxCalculation.taxAmount,
                total: taxCalculation.total
            };
        });

        // Calculate due date (default 30 days)
        const paymentTerms = req.body.paymentTerms || 30;
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + paymentTerms);

        // Create invoice
        const invoice = new Invoice({
            order: order._id,
            seller: order.vendor._id,
            buyer: order.customer._id,
            dueDate,
            items,
            subtotal: order.subtotal,
            discount: order.discount || 0,
            shippingCost: order.shippingCost || 0,
            currency: order.currency || 'USD',
            billingAddress: order.billingAddress,
            shippingAddress: order.shippingAddress,
            taxExempt: order.customer.taxExempt || false,
            taxExemptionCertificate: order.customer.taxExemptionCertificate,
            notes: req.body.notes,
            termsAndConditions: req.body.termsAndConditions,
            status: 'sent'
        });

        await invoice.save();

        res.status(201).json(invoice);
    } catch (error) {
        res.status(400).json({ message: 'Failed to generate invoice', error: error.message });
    }
};

// Record payment
exports.recordPayment = async (req, res) => {
    try {
        const { amount, method, reference, notes } = req.body;

        const invoice = await Invoice.findById(req.params.id);
        if (!invoice) {
            return res.status(404).json({ message: 'Invoice not found' });
        }

        // Add payment
        invoice.payments.push({
            amount,
            date: new Date(),
            method,
            reference,
            notes
        });

        // Calculate total paid
        const totalPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0);

        // Update status
        if (totalPaid >= invoice.total) {
            invoice.status = 'paid';
            invoice.paidDate = new Date();
        } else if (totalPaid > 0) {
            invoice.status = 'partial';
        }

        await invoice.save();
        res.json(invoice);
    } catch (error) {
        res.status(400).json({ message: 'Failed to record payment', error: error.message });
    }
};

// Create credit note
exports.createCreditNote = async (req, res) => {
    try {
        const invoice = await Invoice.findById(req.params.id);
        if (!invoice) {
            return res.status(404).json({ message: 'Invoice not found' });
        }

        const creditNote = new CreditNote({
            invoice: invoice._id,
            reason: req.body.reason,
            items: req.body.items,
            subtotal: req.body.subtotal,
            totalTax: req.body.totalTax,
            total: req.body.total
        });

        await creditNote.save();

        // Add to invoice
        invoice.creditNotes.push(creditNote._id);
        await invoice.save();

        res.status(201).json(creditNote);
    } catch (error) {
        res.status(400).json({ message: 'Failed to create credit note', error: error.message });
    }
};

// Send invoice reminder
exports.sendReminder = async (req, res) => {
    try {
        const invoice = await Invoice.findById(req.params.id)
            .populate('buyer', 'email name');

        if (!invoice) {
            return res.status(404).json({ message: 'Invoice not found' });
        }

        const reminderType = req.body.type || 'overdue';

        // Record reminder
        invoice.remindersSent.push({
            type: reminderType,
            sentAt: new Date(),
            recipient: invoice.buyer.email
        });

        await invoice.save();

        // In production, send actual email here
        // await emailService.sendInvoiceReminder(invoice, reminderType);

        res.json({ message: 'Reminder sent successfully', invoice });
    } catch (error) {
        res.status(500).json({ message: 'Failed to send reminder', error: error.message });
    }
};

// Get tax report
exports.getTaxReport = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        if (!startDate || !endDate) {
            return res.status(400).json({ message: 'Start date and end date are required' });
        }

        const query = {
            issueDate: {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            },
            status: { $ne: 'cancelled' }
        };

        // Vendor can only see their own
        if (req.user.role === 'vendor') {
            query.seller = req.user.userId;
        }

        const invoices = await Invoice.find(query);

        const report = taxService.generateTaxReport(invoices, {
            startDate,
            endDate
        });

        res.json(report);
    } catch (error) {
        res.status(500).json({ message: 'Failed to generate tax report', error: error.message });
    }
};

// Validate tax exemption
exports.validateTaxExemption = async (req, res) => {
    try {
        const { certificateNumber, expiryDate, jurisdiction } = req.body;

        const validation = taxService.validateTaxExemption({
            certificateNumber,
            expiryDate,
            jurisdiction
        });

        res.json(validation);
    } catch (error) {
        res.status(500).json({ message: 'Failed to validate tax exemption', error: error.message });
    }
};
