const Order = require('../models/Order');
const Product = require('../models/Product');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');

// @desc    Create new order (Checkout)
// @route   POST /api/orders
// @access  Private (Customer)
const createOrder = async (req, res) => {
    try {
        const { items, shippingAddress } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({ message: 'No order items' });
        }

        // 1. Group items by Vendor
        const itemsByVendor = {};

        // We need to fetch product details to verify price and vendor
        // For simplicity, assuming frontend sends correct vendorId, but ideally we fetch from DB
        // Let's fetch all products involved to get their vendor and current price
        const productIds = items.map(item => item.product);
        const products = await Product.find({ _id: { $in: productIds } });

        const productMap = {};
        products.forEach(p => productMap[p._id.toString()] = p);

        // Grouping
        for (const item of items) {
            const product = productMap[item.product];
            if (!product) {
                return res.status(404).json({ message: `Product not found: ${item.product}` });
            }

            const vendorId = product.vendor.toString();

            if (!itemsByVendor[vendorId]) {
                itemsByVendor[vendorId] = [];
            }

            // Calculate price based on quantity (Tiered Pricing Logic)
            // Find the applicable tier
            let unitPrice = product.priceTiers[0].price; // Default to first tier
            // Sort tiers by minQty desc to find the highest matching tier
            const sortedTiers = product.priceTiers.sort((a, b) => b.minQty - a.minQty);
            for (const tier of sortedTiers) {
                if (item.quantity >= tier.minQty) {
                    unitPrice = tier.price;
                    break;
                }
            }

            itemsByVendor[vendorId].push({
                product: product._id,
                name: product.name,
                quantity: item.quantity,
                priceAtPurchase: unitPrice,
                total: unitPrice * item.quantity
            });
        }

        // 2. Create an Order document for each vendor
        const createdOrders = [];
        const parentOrderId = new mongoose.Types.ObjectId().toString(); // Generate a common ID

        for (const vendorId in itemsByVendor) {
            const vendorItems = itemsByVendor[vendorId];
            const totalAmount = vendorItems.reduce((acc, item) => acc + item.total, 0);

            const order = new Order({
                customer: req.user.id,
                vendor: vendorId,
                items: vendorItems,
                totalAmount,
                shippingAddress,
                paymentStatus: 'pending', // Mock payment
                parentOrderId
            });

            const savedOrder = await order.save();
            createdOrders.push(savedOrder);
        }

        res.status(201).json(createdOrders);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/myorders
// @access  Private
const getMyOrders = async (req, res) => {
    try {
        let query = {};
        if (req.user.role === 'admin') {
            query = {}; // Admin sees all
        } else if (req.user.role === 'vendor') {
            query = { vendor: req.user.id };
        } else {
            query = { customer: req.user.id };
        }

        const orders = await Order.find(query)
            .populate('customer', 'name email')
            .populate('vendor', 'name businessDetails')
            .sort({ createdAt: -1 });

        res.json(orders);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('customer', 'name email')
            .populate('vendor', 'name businessDetails');

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Check permissions
        if (
            order.customer._id.toString() !== req.user.id &&
            order.vendor._id.toString() !== req.user.id &&
            req.user.role !== 'admin'
        ) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        res.json(order);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private (Vendor/Admin)
const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Verify vendor owns this order
        if (order.vendor.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(401).json({ message: 'Not authorized' });
        }

        order.status = status;

        if (status === 'shipped' && req.body.shippingDetails) {
            order.shippingDetails = {
                ...req.body.shippingDetails,
                shippedAt: new Date(),
            };
        }

        if (status === 'delivered' && order.status !== 'delivered') {
            // Credit Vendor Wallet
            let wallet = await Wallet.findOne({ user: order.vendor });
            if (!wallet) {
                wallet = await Wallet.create({ user: order.vendor });
            }

            wallet.balance += order.totalAmount;
            await wallet.save();

            await Transaction.create({
                wallet: wallet._id,
                type: 'credit',
                amount: order.totalAmount,
                description: `Earnings from Order #${order._id}`,
                status: 'completed',
                reference: order._id.toString()
            });
        }

        await order.save();

        res.json(order);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Create split shipment for an order
// @route   POST /api/orders/:id/shipments
// @access  Private (Vendor)
const createSplitShipment = async (req, res) => {
    try {
        const { items, carrier, trackingNumber, estimatedDelivery } = req.body;
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (order.vendor.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        const shipmentNumber = `SH-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

        order.shipments.push({
            shipmentNumber,
            items,
            carrier,
            trackingNumber,
            shippedAt: new Date(),
            status: 'shipped'
        });

        order.isPartialShipment = true;

        // Update fulfillment status
        const totalOrderItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
        const shippedItems = order.shipments.reduce((sum, shipment) =>
            sum + shipment.items.reduce((s, item) => s + item.quantity, 0), 0);

        order.fulfillmentDetails = {
            totalItems: totalOrderItems,
            fulfilledItems: shippedItems,
            backorderedItems: order.backorderItems.reduce((sum, item) => sum + item.quantity, 0),
            cancelledItems: 0
        };

        if (shippedItems >= totalOrderItems) {
            order.fulfillmentStatus = 'fulfilled';
            order.status = 'shipped';
        } else {
            order.fulfillmentStatus = 'partially_fulfilled';
        }

        await order.save();

        // Send SMS notification
        const smsService = require('../services/smsService');
        const User = require('../models/User');
        const customer = await User.findById(order.customer);
        if (customer?.phone) {
            smsService.sendOrderShippedSMS(
                customer.phone,
                order._id.toString(),
                trackingNumber
            ).catch(err => console.error('SMS error:', err));
        }

        res.json({
            success: true,
            shipment: order.shipments[order.shipments.length - 1],
            fulfillmentStatus: order.fulfillmentStatus,
            fulfillmentDetails: order.fulfillmentDetails
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all shipments for an order
// @route   GET /api/orders/:id/shipments
// @access  Private
const getOrderShipments = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('shipments.items.product', 'name images');

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Check authorization
        if (order.customer.toString() !== req.user._id.toString() &&
            order.vendor.toString() !== req.user._id.toString() &&
            req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized' });
        }

        res.json({
            orderId: order._id,
            orderNumber: order._id.toString(),
            totalShipments: order.shipments.length,
            fulfillmentStatus: order.fulfillmentStatus,
            fulfillmentDetails: order.fulfillmentDetails,
            shipments: order.shipments
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update shipment status
// @route   PATCH /api/orders/:orderId/shipments/:shipmentId
// @access  Private (Vendor)
const updateShipmentStatus = async (req, res) => {
    try {
        const { status, deliveredAt } = req.body;
        const order = await Order.findById(req.params.orderId);

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (order.vendor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized' });
        }

        const shipment = order.shipments.id(req.params.shipmentId);
        if (!shipment) {
            return res.status(404).json({ message: 'Shipment not found' });
        }

        shipment.status = status;
        if (status === 'delivered' && deliveredAt) {
            shipment.deliveredAt = deliveredAt;
        }

        // Check if all shipments are delivered
        const allDelivered = order.shipments.every(s => s.status === 'delivered');
        if (allDelivered) {
            order.status = 'delivered';
            order.fulfillmentStatus = 'fulfilled';
        }

        await order.save();

        // Send SMS notification for delivery
        if (status === 'delivered') {
            const smsService = require('../services/smsService');
            const User = require('../models/User');
            const customer = await User.findById(order.customer);
            if (customer?.phone) {
                smsService.sendOrderDeliveredSMS(
                    customer.phone,
                    order._id.toString()
                ).catch(err => console.error('SMS error:', err));
            }
        }

        res.json({
            success: true,
            shipment,
            orderStatus: order.status,
            fulfillmentStatus: order.fulfillmentStatus
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Create backorder for unavailable items
// @route   POST /api/orders/:id/backorder
// @access  Private (Vendor)
const createBackorder = async (req, res) => {
    try {
        const { items } = req.body; // Array of { product, quantity, expectedDate }
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (order.vendor.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        items.forEach(item => {
            order.backorderItems.push({
                product: item.product,
                quantity: item.quantity,
                expectedDate: item.expectedDate,
                notificationSent: false
            });
        });

        // Update fulfillment details
        order.fulfillmentDetails = order.fulfillmentDetails || {};
        order.fulfillmentDetails.backorderedItems = order.backorderItems.reduce((sum, item) => sum + item.quantity, 0);

        await order.save();

        // Notify customer
        const smsService = require('../services/smsService');
        const User = require('../models/User');
        const customer = await User.findById(order.customer);
        if (customer?.phone) {
            const earliestDate = items.reduce((earliest, item) =>
                !earliest || new Date(item.expectedDate) < new Date(earliest) ? item.expectedDate : earliest, null);

            smsService.sendSMS(
                customer.phone,
                `Some items in order ${order._id} are on backorder. Expected availability: ${new Date(earliestDate).toLocaleDateString()}`
            ).catch(err => console.error('SMS error:', err));
        }

        res.json({
            success: true,
            backorderItems: order.backorderItems,
            message: 'Backorder created successfully'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all backorders
// @route   GET /api/orders/backorders
// @access  Private
const getBackorders = async (req, res) => {
    try {
        const filter = { 'backorderItems.0': { $exists: true } };

        if (req.user.role === 'vendor') {
            filter.vendor = req.user._id;
        } else if (req.user.role === 'buyer') {
            filter.customer = req.user._id;
        }

        const orders = await Order.find(filter)
            .populate('customer', 'name email')
            .populate('vendor', 'name')
            .populate('backorderItems.product', 'name images sku')
            .sort({ 'backorderItems.expectedDate': 1 });

        res.json({
            totalBackorders: orders.length,
            orders: orders.map(order => ({
                orderId: order._id,
                customer: order.customer,
                vendor: order.vendor,
                backorderItems: order.backorderItems,
                orderDate: order.createdAt
            }))
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Create recurring order
// @route   POST /api/orders/recurring
// @access  Private (Customer)
const createRecurringOrder = async (req, res) => {
    try {
        const { items, shippingAddress, frequency, startDate, endDate } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({ message: 'No order items' });
        }

        if (!frequency || !startDate) {
            return res.status(400).json({ message: 'Frequency and start date are required' });
        }

        // Calculate next order date based on frequency
        const nextOrderDate = calculateNextOrderDate(new Date(startDate), frequency);

        // Create the order (similar to createOrder but with recurring fields)
        const productIds = items.map(item => item.product);
        const products = await Product.find({ _id: { $in: productIds } });
        const productMap = {};
        products.forEach(p => productMap[p._id.toString()] = p);

        const itemsByVendor = {};
        let totalAmount = 0;

        for (const item of items) {
            const product = productMap[item.product];
            if (!product) {
                return res.status(404).json({ message: `Product not found: ${item.product}` });
            }

            const vendorId = product.vendor.toString();
            if (!itemsByVendor[vendorId]) {
                itemsByVendor[vendorId] = [];
            }

            const unitPrice = product.priceTiers[0].price;
            itemsByVendor[vendorId].push({
                product: product._id,
                name: product.name,
                quantity: item.quantity,
                priceAtPurchase: unitPrice
            });

            totalAmount += unitPrice * item.quantity;
        }

        // Create orders for each vendor
        const orders = [];
        for (const vendorId of Object.keys(itemsByVendor)) {
            const order = await Order.create({
                customer: req.user._id,
                vendor: vendorId,
                items: itemsByVendor[vendorId],
                totalAmount,
                shippingAddress,
                isRecurring: true,
                recurringSchedule: {
                    frequency,
                    startDate: new Date(startDate),
                    endDate: endDate ? new Date(endDate) : null,
                    nextOrderDate,
                    isActive: true
                }
            });
            orders.push(order);
        }

        res.status(201).json({
            success: true,
            message: 'Recurring order created successfully',
            orders,
            nextOrderDate
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Process recurring orders (scheduled job)
// @route   POST /api/orders/recurring/process
// @access  Private (Admin/System)
const processRecurringOrders = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Find all recurring orders due today
        const dueOrders = await Order.find({
            isRecurring: true,
            'recurringSchedule.isActive': true,
            'recurringSchedule.nextOrderDate': { $lte: today }
        }).populate('customer vendor');

        const processedOrders = [];

        for (const recurringOrder of dueOrders) {
            // Check if end date has passed
            if (recurringOrder.recurringSchedule.endDate &&
                new Date(recurringOrder.recurringSchedule.endDate) < today) {
                recurringOrder.recurringSchedule.isActive = false;
                await recurringOrder.save();
                continue;
            }

            // Create a new order based on recurring order
            const newOrder = await Order.create({
                customer: recurringOrder.customer._id,
                vendor: recurringOrder.vendor._id,
                items: recurringOrder.items,
                totalAmount: recurringOrder.totalAmount,
                shippingAddress: recurringOrder.shippingAddress,
                parentOrderId: recurringOrder._id.toString(),
                tags: ['recurring', 'auto-generated']
            });

            // Update next order date
            recurringOrder.recurringSchedule.nextOrderDate = calculateNextOrderDate(
                today,
                recurringOrder.recurringSchedule.frequency
            );
            recurringOrder.recurringSchedule.lastProcessedDate = today;
            await recurringOrder.save();

            processedOrders.push(newOrder);
        }

        res.json({
            success: true,
            processedCount: processedOrders.length,
            orders: processedOrders
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update recurring order
// @route   PATCH /api/orders/:id/recurring
// @access  Private (Customer)
const updateRecurringOrder = async (req, res) => {
    try {
        const { frequency, nextOrderDate, endDate, isActive } = req.body;
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (!order.isRecurring) {
            return res.status(400).json({ message: 'This is not a recurring order' });
        }

        if (order.customer.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        if (frequency) order.recurringSchedule.frequency = frequency;
        if (nextOrderDate) order.recurringSchedule.nextOrderDate = new Date(nextOrderDate);
        if (endDate !== undefined) order.recurringSchedule.endDate = endDate ? new Date(endDate) : null;
        if (isActive !== undefined) order.recurringSchedule.isActive = isActive;

        await order.save();

        res.json({
            success: true,
            recurringSchedule: order.recurringSchedule
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Cancel recurring order
// @route   DELETE /api/orders/:id/recurring
// @access  Private (Customer)
const cancelRecurringOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (!order.isRecurring) {
            return res.status(400).json({ message: 'This is not a recurring order' });
        }

        if (order.customer.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        order.recurringSchedule.isActive = false;
        await order.save();

        res.json({
            success: true,
            message: 'Recurring order cancelled successfully'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Partial fulfill order
// @route   POST /api/orders/:id/fulfill
// @access  Private (Vendor)
const partialFulfillOrder = async (req, res) => {
    try {
        const { fulfilledItems } = req.body; // Array of { product, quantity }
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (order.vendor.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
        const fulfilledCount = fulfilledItems.reduce((sum, item) => sum + item.quantity, 0);

        order.fulfillmentDetails = {
            totalItems,
            fulfilledItems: (order.fulfillmentDetails?.fulfilledItems || 0) + fulfilledCount,
            backorderedItems: order.backorderItems.reduce((sum, item) => sum + item.quantity, 0),
            cancelledItems: order.fulfillmentDetails?.cancelledItems || 0
        };

        if (order.fulfillmentDetails.fulfilledItems >= totalItems) {
            order.fulfillmentStatus = 'fulfilled';
        } else {
            order.fulfillmentStatus = 'partially_fulfilled';
        }

        await order.save();

        res.json({
            success: true,
            fulfillmentStatus: order.fulfillmentStatus,
            fulfillmentDetails: order.fulfillmentDetails
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get orders by scheduled delivery date
// @route   GET /api/orders/scheduled
// @access  Private
const getOrdersByScheduledDate = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const filter = {
            scheduledDeliveryDate: {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        };

        if (req.user.role === 'vendor') {
            filter.vendor = req.user._id;
        } else if (req.user.role === 'buyer') {
            filter.customer = req.user._id;
        }

        const orders = await Order.find(filter)
            .populate('customer', 'name email')
            .populate('vendor', 'name')
            .sort({ scheduledDeliveryDate: 1 });

        res.json({
            total: orders.length,
            orders
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// Helper function to calculate next order date
function calculateNextOrderDate(currentDate, frequency) {
    const date = new Date(currentDate);

    switch (frequency) {
        case 'daily':
            date.setDate(date.getDate() + 1);
            break;
        case 'weekly':
            date.setDate(date.getDate() + 7);
            break;
        case 'bi-weekly':
            date.setDate(date.getDate() + 14);
            break;
        case 'monthly':
            date.setMonth(date.getMonth() + 1);
            break;
        case 'quarterly':
            date.setMonth(date.getMonth() + 3);
            break;
        case 'yearly':
            date.setFullYear(date.getFullYear() + 1);
            break;
        default:
            date.setDate(date.getDate() + 7); // Default to weekly
    }

    return date;
}
module.exports = {
    createOrder,
    getMyOrders,
    getOrderById,
    updateOrderStatus,
    createSplitShipment,
    getOrderShipments,
    updateShipmentStatus,
    createBackorder,
    getBackorders,
    createRecurringOrder,
    processRecurringOrders,
    updateRecurringOrder,
    cancelRecurringOrder,
    partialFulfillOrder,
    getOrdersByScheduledDate
};