const { CustomerNote, CustomerSegment } = require('../models/Customer');
const User = require('../models/User');
const Order = require('../models/Order');

// @desc    Add customer note
// @route   POST /api/crm/customers/:customerId/notes
// @access  Private (Vendor/Admin)
const addCustomerNote = async (req, res) => {
    try {
        const { note, type, isPrivate } = req.body;

        const customer = await User.findById(req.params.customerId);
        if (!customer) {
            return res.status(404).json({ message: 'Customer not found' });
        }

        const customerNote = await CustomerNote.create({
            customer: req.params.customerId,
            createdBy: req.user.id,
            note,
            type: type || 'general',
            isPrivate: isPrivate !== false,
        });

        res.status(201).json(customerNote);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get customer notes
// @route   GET /api/crm/customers/:customerId/notes
// @access  Private (Vendor/Admin)
const getCustomerNotes = async (req, res) => {
    try {
        const notes = await CustomerNote.find({ customer: req.params.customerId })
            .populate('createdBy', 'name')
            .sort({ createdAt: -1 });

        res.json(notes);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get customer profile with analytics
// @route   GET /api/crm/customers/:customerId/profile
// @access  Private (Vendor/Admin)
const getCustomerProfile = async (req, res) => {
    try {
        const customer = await User.findById(req.params.customerId)
            .select('-password');

        if (!customer) {
            return res.status(404).json({ message: 'Customer not found' });
        }

        // Get order analytics
        const orders = await Order.find({ customer: req.params.customerId });
        const totalOrders = orders.length;
        const totalSpent = orders.reduce((sum, o) => sum + o.totalAmount, 0);
        const averageOrderValue = totalOrders > 0 ? totalSpent / totalOrders : 0;

        // Get order status breakdown
        const ordersByStatus = orders.reduce((acc, order) => {
            acc[order.status] = (acc[order.status] || 0) + 1;
            return acc;
        }, {});

        // Get recent orders
        const recentOrders = orders.sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);

        res.json({
            customer,
            analytics: {
                totalOrders,
                totalSpent,
                averageOrderValue,
                ordersByStatus,
                firstOrder: orders.length > 0 ? orders[0].createdAt : null,
                lastOrder: recentOrders.length > 0 ? recentOrders[0].createdAt : null,
            },
            recentOrders,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get purchase history
// @route   GET /api/crm/customers/:customerId/purchases
// @access  Private (Vendor/Admin)
const getPurchaseHistory = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;

        const orders = await Order.find({ customer: req.params.customerId })
            .populate('items.product', 'name')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Order.countDocuments({ customer: req.params.customerId });

        res.json({
            orders,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Create customer segment
// @route   POST /api/crm/segments
// @access  Private (Admin)
const createCustomerSegment = async (req, res) => {
    try {
        const { name, description, criteria } = req.body;

        const segment = await CustomerSegment.create({
            name,
            description,
            criteria,
        });

        // Auto-populate segment based on criteria
        await updateSegmentCustomers(segment._id);

        res.status(201).json(segment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all customer segments
// @route   GET /api/crm/segments
// @access  Private (Admin)
const getCustomerSegments = async (req, res) => {
    try {
        const segments = await CustomerSegment.find()
            .populate('customers', 'name email');

        res.json(segments);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// Helper function to update segment customers
const updateSegmentCustomers = async (segmentId) => {
    try {
        const segment = await CustomerSegment.findById(segmentId);
        if (!segment) return;

        const { criteria } = segment;
        const query = { role: 'customer' };

        // Build query based on criteria
        if (criteria.joinedAfter) {
            query.createdAt = { $gte: new Date(criteria.joinedAfter) };
        }
        if (criteria.joinedBefore) {
            query.createdAt = { ...query.createdAt, $lte: new Date(criteria.joinedBefore) };
        }

        const customers = await User.find(query).select('_id');
        const customerIds = customers.map(c => c._id);

        // Filter by order criteria if specified
        if (criteria.minOrders || criteria.maxOrders || criteria.minOrderValue || criteria.maxOrderValue) {
            const orderAggregation = await Order.aggregate([
                { $match: { customer: { $in: customerIds } } },
                {
                    $group: {
                        _id: '$customer',
                        totalOrders: { $sum: 1 },
                        totalSpent: { $sum: '$totalAmount' },
                    },
                },
            ]);

            const filteredCustomers = orderAggregation.filter(c => {
                if (criteria.minOrders && c.totalOrders < criteria.minOrders) return false;
                if (criteria.maxOrders && c.totalOrders > criteria.maxOrders) return false;
                if (criteria.minOrderValue && c.totalSpent < criteria.minOrderValue) return false;
                if (criteria.maxOrderValue && c.totalSpent > criteria.maxOrderValue) return false;
                return true;
            });

            segment.customers = filteredCustomers.map(c => c._id);
        } else {
            segment.customers = customerIds;
        }

        await segment.save();
        return segment;
    } catch (error) {
        console.error('Error updating segment customers:', error);
    }
};

module.exports = {
    addCustomerNote,
    getCustomerNotes,
    getCustomerProfile,
    getPurchaseHistory,
    createCustomerSegment,
    getCustomerSegments,
};
