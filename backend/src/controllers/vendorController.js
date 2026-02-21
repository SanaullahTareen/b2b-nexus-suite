const { VendorRating, VendorPerformance, VendorCommission, VendorPayout } = require('../models/Vendor');
const Order = require('../models/Order');
const User = require('../models/User');

// @desc    Add vendor rating
// @route   POST /api/vendors/:vendorId/ratings
// @access  Private
const addVendorRating = async (req, res) => {
    try {
        const { orderId, rating, aspects, comment } = req.body;

        // Check if order exists and user is the customer
        const order = await Order.findOne({
            _id: orderId,
            customer: req.user.id,
            vendor: req.params.vendorId,
        });

        if (!order) {
            return res.status(404).json({ message: 'Order not found or unauthorized' });
        }

        // Check if already rated
        const existingRating = await VendorRating.findOne({
            vendor: req.params.vendorId,
            customer: req.user.id,
            order: orderId,
        });

        if (existingRating) {
            return res.status(400).json({ message: 'Already rated this vendor for this order' });
        }

        const vendorRating = await VendorRating.create({
            vendor: req.params.vendorId,
            customer: req.user.id,
            order: orderId,
            rating,
            aspects,
            comment,
        });

        // Update vendor performance
        await updateVendorPerformance(req.params.vendorId);

        res.status(201).json(vendorRating);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get vendor ratings
// @route   GET /api/vendors/:vendorId/ratings
// @access  Public
const getVendorRatings = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;

        const ratings = await VendorRating.find({ vendor: req.params.vendorId })
            .populate('customer', 'name')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await VendorRating.countDocuments({ vendor: req.params.vendorId });

        res.json({
            ratings,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get vendor performance metrics
// @route   GET /api/vendors/:vendorId/performance
// @access  Private (Admin/Vendor)
const getVendorPerformance = async (req, res) => {
    try {
        let performance = await VendorPerformance.findOne({ vendor: req.params.vendorId });

        if (!performance) {
            performance = await VendorPerformance.create({
                vendor: req.params.vendorId,
            });
        }

        res.json(performance);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update vendor performance (internal function)
const updateVendorPerformance = async (vendorId) => {
    try {
        const orders = await Order.find({ vendor: vendorId });
        const ratings = await VendorRating.find({ vendor: vendorId });

        const totalOrders = orders.length;
        const completedOrders = orders.filter(o => o.status === 'delivered').length;
        const cancelledOrders = orders.filter(o => o.status === 'cancelled').length;
        const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);

        const averageRating = ratings.length > 0
            ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
            : 0;

        let performance = await VendorPerformance.findOne({ vendor: vendorId });

        if (!performance) {
            performance = new VendorPerformance({ vendor: vendorId });
        }

        performance.totalOrders = totalOrders;
        performance.completedOrders = completedOrders;
        performance.cancelledOrders = cancelledOrders;
        performance.totalRevenue = totalRevenue;
        performance.averageRating = averageRating;
        performance.totalRatings = ratings.length;
        performance.lastUpdated = new Date();

        await performance.save();
        return performance;
    } catch (error) {
        console.error('Error updating vendor performance:', error);
    }
};

// @desc    Get vendor commission settings
// @route   GET /api/vendors/:vendorId/commission
// @access  Private (Admin)
const getVendorCommission = async (req, res) => {
    try {
        let commission = await VendorCommission.findOne({ vendor: req.params.vendorId });

        if (!commission) {
            commission = await VendorCommission.create({
                vendor: req.params.vendorId,
            });
        }

        res.json(commission);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update vendor commission
// @route   PUT /api/vendors/:vendorId/commission
// @access  Private (Admin)
const updateVendorCommission = async (req, res) => {
    try {
        const { commissionRate, flatFee, period } = req.body;

        let commission = await VendorCommission.findOne({ vendor: req.params.vendorId });

        if (!commission) {
            commission = new VendorCommission({ vendor: req.params.vendorId });
        }

        if (commissionRate !== undefined) commission.commissionRate = commissionRate;
        if (flatFee !== undefined) commission.flatFee = flatFee;
        if (period) commission.period = period;

        await commission.save();
        res.json(commission);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Create vendor payout
// @route   POST /api/vendors/:vendorId/payouts
// @access  Private (Admin)
const createVendorPayout = async (req, res) => {
    try {
        const { orderIds, paymentMethod } = req.body;

        const orders = await Order.find({
            _id: { $in: orderIds },
            vendor: req.params.vendorId,
            paymentStatus: 'paid',
        });

        if (orders.length === 0) {
            return res.status(400).json({ message: 'No valid paid orders found' });
        }

        const commission = await VendorCommission.findOne({ vendor: req.params.vendorId });
        const commissionRate = commission ? commission.commissionRate : 10;

        const amount = orders.reduce((sum, o) => sum + o.totalAmount, 0);
        const commissionAmount = (amount * commissionRate) / 100;
        const netAmount = amount - commissionAmount;

        const payout = await VendorPayout.create({
            vendor: req.params.vendorId,
            amount,
            commission: commissionAmount,
            netAmount,
            orders: orderIds,
            paymentMethod,
            status: 'pending',
        });

        res.status(201).json(payout);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get vendor payouts
// @route   GET /api/vendors/:vendorId/payouts
// @access  Private (Vendor/Admin)
const getVendorPayouts = async (req, res) => {
    try {
        const payouts = await VendorPayout.find({ vendor: req.params.vendorId })
            .sort({ createdAt: -1 })
            .populate('orders', 'orderNumber totalAmount');

        res.json(payouts);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Process payout
// @route   PUT /api/vendors/payouts/:payoutId/process
// @access  Private (Admin)
const processPayout = async (req, res) => {
    try {
        const { transactionId } = req.body;

        const payout = await VendorPayout.findById(req.params.payoutId);
        if (!payout) {
            return res.status(404).json({ message: 'Payout not found' });
        }

        payout.status = 'completed';
        payout.transactionId = transactionId;
        payout.processedAt = new Date();
        await payout.save();

        res.json(payout);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    addVendorRating,
    getVendorRatings,
    getVendorPerformance,
    getVendorCommission,
    updateVendorCommission,
    createVendorPayout,
    getVendorPayouts,
    processPayout,
};
