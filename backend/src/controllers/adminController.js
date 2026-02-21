const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Payment = require('../models/Payment');
const { VendorPerformance } = require('../models/Vendor');
const ActivityLog = require('../models/ActivityLog');

// @desc    Get admin dashboard stats
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
const getDashboardStats = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const dateFilter = {};

        if (startDate && endDate) {
            dateFilter.createdAt = {
                $gte: new Date(startDate),
                $lte: new Date(endDate),
            };
        }

        // User stats
        const totalUsers = await User.countDocuments();
        const totalVendors = await User.countDocuments({ role: 'vendor' });
        const totalBuyers = await User.countDocuments({ role: 'customer' });
        const pendingVendors = await User.countDocuments({ role: 'vendor', isVerified: false });
        const newUsers = await User.countDocuments({
            ...dateFilter,
        });

        // Product stats
        const totalProducts = await Product.countDocuments();
        const pendingProducts = await Product.countDocuments({ status: 'pending' });
        const approvedProducts = await Product.countDocuments({ status: 'approved' });
        const rejectedProducts = await Product.countDocuments({ status: 'rejected' });

        // Order stats
        const totalOrders = await Order.countDocuments(dateFilter);
        const pendingOrders = await Order.countDocuments({ status: 'pending', ...dateFilter });
        const completedOrders = await Order.countDocuments({ status: 'delivered', ...dateFilter });
        const cancelledOrders = await Order.countDocuments({ status: 'cancelled', ...dateFilter });

        // Revenue stats
        const revenueData = await Order.aggregate([
            { $match: { paymentStatus: 'paid', ...dateFilter } },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$totalAmount' },
                    averageOrderValue: { $avg: '$totalAmount' },
                },
            },
        ]);

        const revenue = revenueData.length > 0 ? revenueData[0] : { totalRevenue: 0, averageOrderValue: 0 };

        // Payment stats
        const paymentStats = await Payment.aggregate([
            { $match: dateFilter },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 },
                    total: { $sum: '$amount' },
                },
            },
        ]);

        // Recent activities
        const recentActivities = await ActivityLog.find()
            .populate('user', 'name email')
            .sort({ createdAt: -1 })
            .limit(10);

        // Top vendors by revenue
        const topVendors = await VendorPerformance.find()
            .populate('vendor', 'name email businessDetails')
            .sort({ totalRevenue: -1 })
            .limit(5);

        // Monthly revenue trend
        const monthlyRevenue = await Order.aggregate([
            { $match: { paymentStatus: 'paid' } },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' },
                    },
                    revenue: { $sum: '$totalAmount' },
                    orders: { $sum: 1 },
                },
            },
            { $sort: { '_id.year': -1, '_id.month': -1 } },
            { $limit: 12 },
        ]);

        res.json({
            users: {
                total: totalUsers,
                vendors: totalVendors,
                buyers: totalBuyers,
                pendingVendors,
                newUsers,
            },
            products: {
                total: totalProducts,
                pending: pendingProducts,
                approved: approvedProducts,
                rejected: rejectedProducts,
            },
            orders: {
                total: totalOrders,
                pending: pendingOrders,
                completed: completedOrders,
                cancelled: cancelledOrders,
            },
            revenue: {
                total: revenue.totalRevenue,
                averageOrderValue: revenue.averageOrderValue,
            },
            paymentStats,
            recentActivities,
            topVendors,
            monthlyRevenue,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin)
const getAllUsers = async (req, res) => {
    try {
        const { role, status, search, page = 1, limit = 20 } = req.query;
        const query = {};

        if (role) query.role = role;
        if (status) query.status = status;
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
            ];
        }

        const users = await User.find(query)
            .select('-password')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await User.countDocuments(query);

        res.json({
            users,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update user status
// @route   PUT /api/admin/users/:userId/status
// @access  Private (Admin)
const updateUserStatus = async (req, res) => {
    try {
        const { status } = req.body;

        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.status = status;
        await user.save();

        await ActivityLog.create({
            user: req.user.id,
            action: `Updated user status to ${status}`,
            actionType: 'update',
            resource: 'User',
            resourceId: user._id,
            status: 'success',
        });

        res.json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Verify vendor
// @route   PUT /api/admin/users/:userId/verify
// @access  Private (Admin)
const verifyVendor = async (req, res) => {
    try {
        const { isVerified } = req.body;

        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.role !== 'vendor') {
            return res.status(400).json({ message: 'User is not a vendor' });
        }

        user.isVerified = isVerified;
        await user.save();

        await ActivityLog.create({
            user: req.user.id,
            action: `${isVerified ? 'Verified' : 'Unverified'} vendor`,
            actionType: 'update',
            resource: 'User',
            resourceId: user._id,
            status: 'success',
        });

        res.json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all orders (admin)
// @route   GET /api/admin/orders
// @access  Private (Admin)
const getAllOrders = async (req, res) => {
    try {
        const { status, paymentStatus, search, page = 1, limit = 20 } = req.query;
        const query = {};

        if (status) query.status = status;
        if (paymentStatus) query.paymentStatus = paymentStatus;
        if (search) {
            // Search by order ID or customer name
            const users = await User.find({
                name: { $regex: search, $options: 'i' },
            }).select('_id');
            query.$or = [
                { _id: search },
                { customer: { $in: users.map(u => u._id) } },
            ];
        }

        const orders = await Order.find(query)
            .populate('customer', 'name email')
            .populate('vendor', 'name businessDetails')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Order.countDocuments(query);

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

// @desc    Get all products for moderation
// @route   GET /api/admin/products
// @access  Private (Admin)
const getAllProductsAdmin = async (req, res) => {
    try {
        const { status, search, page = 1, limit = 20 } = req.query;
        const query = {};

        if (status) query.status = status;
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { category: { $regex: search, $options: 'i' } },
            ];
        }

        const products = await Product.find(query)
            .populate('vendor', 'name email businessDetails')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Product.countDocuments(query);

        res.json({
            products,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Bulk approve/reject products
// @route   PUT /api/admin/products/bulk-action
// @access  Private (Admin)
const bulkProductAction = async (req, res) => {
    try {
        const { productIds, action } = req.body;

        if (!['approved', 'rejected'].includes(action)) {
            return res.status(400).json({ message: 'Invalid action' });
        }

        await Product.updateMany(
            { _id: { $in: productIds } },
            { status: action }
        );

        await ActivityLog.create({
            user: req.user.id,
            action: `Bulk ${action} ${productIds.length} products`,
            actionType: 'update',
            resource: 'Product',
            status: 'success',
        });

        res.json({ message: `Products ${action} successfully` });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get system settings
// @route   GET /api/admin/settings
// @access  Private (Admin)
const getSystemSettings = async (req, res) => {
    try {
        // This would typically come from a Settings collection
        // For now, return hardcoded settings
        const settings = {
            general: {
                siteName: 'B2B Platform',
                siteEmail: 'admin@b2bplatform.com',
                currency: 'USD',
                timezone: 'UTC',
            },
            commission: {
                defaultRate: 10,
                minimumPayout: 100,
            },
            email: {
                enabled: true,
                orderConfirmation: true,
                shipmentUpdates: true,
            },
            payment: {
                stripeEnabled: true,
                paypalEnabled: false,
                codEnabled: true,
            },
        };

        res.json(settings);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update system settings
// @route   PUT /api/admin/settings
// @access  Private (Admin)
const updateSystemSettings = async (req, res) => {
    try {
        // In a real app, save to Settings collection
        const settings = req.body;

        await ActivityLog.create({
            user: req.user.id,
            action: 'Updated system settings',
            actionType: 'update',
            resource: 'Settings',
            status: 'success',
        });

        res.json({ message: 'Settings updated successfully', settings });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getDashboardStats,
    getAllUsers,
    updateUserStatus,
    verifyVendor,
    getAllOrders,
    getAllProductsAdmin,
    bulkProductAction,
    getSystemSettings,
    updateSystemSettings,
};
