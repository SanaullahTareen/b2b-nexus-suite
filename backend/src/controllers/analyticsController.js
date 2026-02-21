const Order = require('../models/Order');
const Product = require('../models/Product');
const ShipmentTracking = require('../models/ShipmentTracking');
const Compliance = require('../models/Compliance');
const PricingRule = require('../models/PricingRule');
const Quote = require('../models/Quote');
const Contract = require('../models/Contract');

// @desc    Get landed cost analytics
// @route   GET /api/analytics/landed-cost
// @access  Private (Admin/Customer)
const getLandedCostAnalytics = async (req, res) => {
    try {
        const { startDate, endDate, vendor, product } = req.query;

        let query = {};
        if (startDate && endDate) {
            query.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
        }
        if (vendor) query.vendor = vendor;
        if (product) query.rfq = product;

        const quotes = await Quote.find(query)
            .populate('vendor', 'name')
            .populate('rfq', 'title');

        const analytics = {
            totalQuotes: quotes.length,
            averageLandedCost: quotes.reduce((sum, q) => sum + q.pricing.landedCost, 0) / quotes.length || 0,
            costBreakdown: {
                averageSubtotal: quotes.reduce((sum, q) => sum + q.pricing.subtotal, 0) / quotes.length || 0,
                averageTaxes: quotes.reduce((sum, q) => sum + q.pricing.taxes, 0) / quotes.length || 0,
                averageShipping: quotes.reduce((sum, q) => sum + q.pricing.shipping, 0) / quotes.length || 0,
                averageDuties: quotes.reduce((sum, q) => sum + q.pricing.duties, 0) / quotes.length || 0,
                averageInsurance: quotes.reduce((sum, q) => sum + q.pricing.insurance, 0) / quotes.length || 0
            },
            byVendor: {},
            byIncoterm: {}
        };

        // Group by vendor
        quotes.forEach(quote => {
            const vendorName = quote.vendor.name;
            if (!analytics.byVendor[vendorName]) {
                analytics.byVendor[vendorName] = {
                    count: 0,
                    totalLandedCost: 0,
                    averageLandedCost: 0
                };
            }
            analytics.byVendor[vendorName].count++;
            analytics.byVendor[vendorName].totalLandedCost += quote.pricing.landedCost;
            analytics.byVendor[vendorName].averageLandedCost =
                analytics.byVendor[vendorName].totalLandedCost / analytics.byVendor[vendorName].count;
        });

        // Group by Incoterm
        quotes.forEach(quote => {
            const incoterm = quote.pricing.incoterms;
            if (!analytics.byIncoterm[incoterm]) {
                analytics.byIncoterm[incoterm] = {
                    count: 0,
                    totalLandedCost: 0,
                    averageLandedCost: 0
                };
            }
            analytics.byIncoterm[incoterm].count++;
            analytics.byIncoterm[incoterm].totalLandedCost += quote.pricing.landedCost;
            analytics.byIncoterm[incoterm].averageLandedCost =
                analytics.byIncoterm[incoterm].totalLandedCost / analytics.byIncoterm[incoterm].count;
        });

        res.json(analytics);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get vendor scorecard
// @route   GET /api/analytics/vendor-scorecard/:vendorId
// @access  Private
const getVendorScorecard = async (req, res) => {
    try {
        const vendorId = req.params.vendorId;

        // Get compliance data
        const compliance = await Compliance.findOne({ vendor: vendorId });

        // Get orders
        const orders = await Order.find({ vendor: vendorId });
        const totalOrders = orders.length;
        const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);

        // Get shipments
        const shipments = await ShipmentTracking.find({ vendor: vendorId });
        const totalShipments = shipments.length;
        const onTimeDeliveries = shipments.filter(s => s.status === 'delivered' &&
            s.actualDelivery && s.expectedDelivery &&
            s.actualDelivery <= s.expectedDelivery).length;
        const onTimeDeliveryRate = totalShipments > 0 ? (onTimeDeliveries / totalShipments) * 100 : 0;

        // Quality issues
        const qualityIssues = shipments.reduce((sum, s) => sum + s.issues.length, 0);
        const defectRate = totalShipments > 0 ? (qualityIssues / totalShipments) * 100 : 0;

        // Get quotes
        const quotes = await Quote.find({ vendor: vendorId });
        const averageScore = quotes.reduce((sum, q) => sum + (q.score || 0), 0) / quotes.length || 0;

        // Get contracts
        const contracts = await Contract.find({ vendor: vendorId, status: 'active' });
        const activeContracts = contracts.length;

        const scorecard = {
            vendor: vendorId,
            complianceScore: compliance?.overallScore || 0,
            performanceMetrics: {
                totalOrders,
                totalRevenue,
                onTimeDeliveryRate: onTimeDeliveryRate.toFixed(2),
                defectRate: defectRate.toFixed(2),
                averageQuoteScore: averageScore.toFixed(2)
            },
            complianceDetails: compliance ? {
                esgScore: compliance.esg.overallScore,
                certifications: compliance.certifications.length,
                riskLevel: compliance.riskAssessment.riskLevel,
                violations: compliance.violations.length
            } : null,
            contractStatus: {
                activeContracts,
                totalContractValue: contracts.reduce((sum, c) => sum + (c.contractValue || 0), 0)
            },
            recommendations: []
        };

        // Generate recommendations
        if (onTimeDeliveryRate < 85) {
            scorecard.recommendations.push('Improve on-time delivery performance');
        }
        if (defectRate > 5) {
            scorecard.recommendations.push('Focus on quality control improvements');
        }
        if (compliance && compliance.overallScore < 70) {
            scorecard.recommendations.push('Address compliance deficiencies');
        }

        res.json(scorecard);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get margin analysis
// @route   GET /api/analytics/margin-analysis
// @access  Private (Vendor/Admin)
const getMarginAnalysis = async (req, res) => {
    try {
        let query = {};
        if (req.user.role === 'vendor') {
            query.vendor = req.user.id;
        }

        const pricingRules = await PricingRule.find(query)
            .populate('product', 'name basePrice');

        const orders = await Order.find(query)
            .populate('orderItems.product', 'name basePrice');

        const marginData = {
            totalOrders: orders.length,
            totalRevenue: orders.reduce((sum, o) => sum + o.totalAmount, 0),
            averageMargin: 0,
            byProduct: {},
            byPricingRule: {},
            marginDistribution: {
                low: 0,    // < 15%
                medium: 0, // 15-30%
                high: 0    // > 30%
            }
        };

        // Analyze margins by product
        orders.forEach(order => {
            order.orderItems.forEach(item => {
                const productId = item.product._id.toString();
                const productName = item.product.name;
                const basePrice = item.product.basePrice;
                const sellingPrice = item.price;
                const margin = basePrice > 0 ? ((sellingPrice - basePrice) / sellingPrice) * 100 : 0;

                if (!marginData.byProduct[productName]) {
                    marginData.byProduct[productName] = {
                        count: 0,
                        totalRevenue: 0,
                        averageMargin: 0,
                        margins: []
                    };
                }

                marginData.byProduct[productName].count += item.quantity;
                marginData.byProduct[productName].totalRevenue += sellingPrice * item.quantity;
                marginData.byProduct[productName].margins.push(margin);

                // Margin distribution
                if (margin < 15) marginData.marginDistribution.low++;
                else if (margin <= 30) marginData.marginDistribution.medium++;
                else marginData.marginDistribution.high++;
            });
        });

        // Calculate averages
        Object.keys(marginData.byProduct).forEach(product => {
            const margins = marginData.byProduct[product].margins;
            marginData.byProduct[product].averageMargin =
                margins.reduce((sum, m) => sum + m, 0) / margins.length;
            delete marginData.byProduct[product].margins; // Remove raw data
        });

        // Analyze pricing rules
        pricingRules.forEach(rule => {
            const ruleType = rule.ruleType;
            if (!marginData.byPricingRule[ruleType]) {
                marginData.byPricingRule[ruleType] = {
                    count: 0,
                    minMargin: rule.marginControls?.minimumMargin || 0,
                    targetMargin: rule.marginControls?.targetMargin || 0
                };
            }
            marginData.byPricingRule[ruleType].count++;
        });

        res.json(marginData);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get exception dashboard
// @route   GET /api/analytics/exceptions
// @access  Private (Admin)
const getExceptionDashboard = async (req, res) => {
    try {
        const exceptions = {
            qualityIssues: [],
            deliveryDelays: [],
            complianceViolations: [],
            pricingDeviations: [],
            contractBreaches: []
        };

        // Quality issues from shipments
        const shipmentsWithIssues = await ShipmentTracking.find({
            'issues.0': { $exists: true }
        })
            .populate('order')
            .populate('vendor', 'name')
            .sort({ createdAt: -1 })
            .limit(20);

        exceptions.qualityIssues = shipmentsWithIssues.map(s => ({
            trackingNumber: s.trackingNumber,
            vendor: s.vendor.name,
            issues: s.issues.length,
            severity: s.issues.some(i => i.severity === 'critical') ? 'critical' :
                s.issues.some(i => i.severity === 'high') ? 'high' : 'medium',
            reportedAt: s.issues[s.issues.length - 1]?.reportedAt
        }));

        // Delivery delays
        const delayedShipments = await ShipmentTracking.find({
            status: { $ne: 'delivered' },
            expectedDelivery: { $lt: new Date() }
        })
            .populate('vendor', 'name')
            .sort({ expectedDelivery: 1 })
            .limit(20);

        exceptions.deliveryDelays = delayedShipments.map(s => ({
            trackingNumber: s.trackingNumber,
            vendor: s.vendor.name,
            expectedDelivery: s.expectedDelivery,
            daysOverdue: Math.ceil((new Date() - s.expectedDelivery) / (1000 * 60 * 60 * 24)),
            currentStatus: s.status
        }));

        // Compliance violations
        const violations = await Compliance.find({
            'violations.0': { $exists: true }
        })
            .populate('vendor', 'name')
            .sort({ 'violations.0.date': -1 })
            .limit(20);

        exceptions.complianceViolations = violations.flatMap(c =>
            c.violations.map(v => ({
                vendor: c.vendor.name,
                violationType: v.violationType,
                severity: v.severity,
                date: v.date,
                status: v.status
            }))
        ).slice(0, 20);

        // Pricing deviations (orders with prices below minimum margin)
        const pricingRules = await PricingRule.find({
            'marginControls.minimumMargin': { $exists: true }
        }).populate('product');

        const productMargins = {};
        pricingRules.forEach(rule => {
            if (rule.product) {
                productMargins[rule.product._id.toString()] = rule.marginControls.minimumMargin;
            }
        });

        const orders = await Order.find({
            status: { $in: ['pending', 'processing'] }
        }).populate('orderItems.product');

        orders.forEach(order => {
            order.orderItems.forEach(item => {
                const productId = item.product._id.toString();
                const minMargin = productMargins[productId];
                if (minMargin) {
                    const actualMargin = ((item.price - item.product.basePrice) / item.price) * 100;
                    if (actualMargin < minMargin) {
                        exceptions.pricingDeviations.push({
                            orderId: order._id,
                            product: item.product.name,
                            actualMargin: actualMargin.toFixed(2),
                            minimumMargin: minMargin,
                            deviation: (minMargin - actualMargin).toFixed(2)
                        });
                    }
                }
            });
        });

        // Contract breaches (expired or near expiration without renewal)
        const expiredContracts = await Contract.find({
            status: 'active',
            expirationDate: { $lt: new Date() }
        })
            .populate('buyer', 'name')
            .populate('vendor', 'name')
            .limit(20);

        exceptions.contractBreaches = expiredContracts.map(c => ({
            contractNumber: c.contractNumber,
            buyer: c.buyer.name,
            vendor: c.vendor.name,
            expirationDate: c.expirationDate,
            daysExpired: Math.ceil((new Date() - c.expirationDate) / (1000 * 60 * 60 * 24))
        }));

        res.json(exceptions);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get sales analytics
// @route   GET /api/analytics/sales
// @access  Private
const getSalesAnalytics = async (req, res) => {
    try {
        const { period = '30', startDate, endDate } = req.query;

        let query = {};
        if (req.user.role === 'vendor') {
            query.vendor = req.user.id;
        } else if (req.user.role === 'customer') {
            query.customer = req.user.id;
        }

        // Date filtering
        if (startDate && endDate) {
            query.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
        } else {
            const daysAgo = new Date();
            daysAgo.setDate(daysAgo.getDate() - parseInt(period));
            query.createdAt = { $gte: daysAgo };
        }

        const orders = await Order.find(query).populate('orderItems.product');

        const analytics = {
            totalOrders: orders.length,
            totalRevenue: orders.reduce((sum, o) => sum + o.totalAmount, 0),
            averageOrderValue: 0,
            ordersByStatus: {},
            topProducts: {},
            revenueByDay: {}
        };

        analytics.averageOrderValue = analytics.totalOrders > 0 ?
            analytics.totalRevenue / analytics.totalOrders : 0;

        // Group by status
        orders.forEach(order => {
            analytics.ordersByStatus[order.status] =
                (analytics.ordersByStatus[order.status] || 0) + 1;

            // Top products
            order.orderItems.forEach(item => {
                const productName = item.product.name;
                if (!analytics.topProducts[productName]) {
                    analytics.topProducts[productName] = {
                        quantity: 0,
                        revenue: 0
                    };
                }
                analytics.topProducts[productName].quantity += item.quantity;
                analytics.topProducts[productName].revenue += item.price * item.quantity;
            });

            // Revenue by day
            const day = order.createdAt.toISOString().split('T')[0];
            analytics.revenueByDay[day] = (analytics.revenueByDay[day] || 0) + order.totalAmount;
        });

        // Convert topProducts to sorted array
        analytics.topProducts = Object.entries(analytics.topProducts)
            .map(([name, data]) => ({ name, ...data }))
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 10);

        res.json(analytics);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get comprehensive dashboard analytics
// @route   GET /api/analytics/dashboard
// @access  Private (Admin/Vendor)
const getDashboardAnalytics = async (req, res) => {
    try {
        const { startDate, endDate, vendorId } = req.query;
        const User = require('../models/User');
        const Payment = require('../models/Payment');

        const dateFilter = {};
        if (startDate || endDate) {
            dateFilter.createdAt = {};
            if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
            if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
        }

        const vendorFilter = vendorId ? { vendor: vendorId } : {};

        const [
            totalRevenue,
            orderStats,
            customerStats,
            productStats,
            topProducts,
            recentOrders
        ] = await Promise.all([
            Order.aggregate([
                { $match: { ...dateFilter, status: 'delivered', ...vendorFilter } },
                { $group: { _id: null, total: { $sum: '$totalAmount' } } }
            ]),

            Order.aggregate([
                { $match: { ...dateFilter, ...vendorFilter } },
                {
                    $group: {
                        _id: '$status',
                        count: { $sum: 1 },
                        totalAmount: { $sum: '$totalAmount' }
                    }
                }
            ]),

            User.countDocuments({ role: 'buyer', ...dateFilter }),

            Product.aggregate([
                { $match: vendorFilter },
                {
                    $group: {
                        _id: null,
                        total: { $sum: 1 },
                        lowStock: {
                            $sum: {
                                $cond: [{ $lte: ['$stock', '$lowStockThreshold'] }, 1, 0]
                            }
                        },
                        outOfStock: {
                            $sum: {
                                $cond: [{ $eq: ['$stock', 0] }, 1, 0]
                            }
                        }
                    }
                }
            ]),

            Order.aggregate([
                { $match: { ...dateFilter, status: 'delivered', ...vendorFilter } },
                { $unwind: '$orderItems' },
                {
                    $group: {
                        _id: '$orderItems.product',
                        totalSold: { $sum: '$orderItems.quantity' },
                        revenue: { $sum: { $multiply: ['$orderItems.quantity', '$orderItems.price'] } }
                    }
                },
                { $sort: { totalSold: -1 } },
                { $limit: 10 },
                {
                    $lookup: {
                        from: 'products',
                        localField: '_id',
                        foreignField: '_id',
                        as: 'productInfo'
                    }
                },
                { $unwind: '$productInfo' }
            ]),

            Order.find({ ...dateFilter, ...vendorFilter })
                .sort({ createdAt: -1 })
                .limit(10)
                .populate('customer', 'name email')
                .populate('vendor', 'name')
        ]);

        res.json({
            summary: {
                totalRevenue: totalRevenue[0]?.total || 0,
                totalOrders: orderStats.reduce((sum, s) => sum + s.count, 0),
                totalCustomers: customerStats,
                totalProducts: productStats[0]?.total || 0,
                lowStockProducts: productStats[0]?.lowStock || 0,
                outOfStockProducts: productStats[0]?.outOfStock || 0
            },
            ordersByStatus: orderStats,
            topProducts: topProducts.map(p => ({
                productId: p._id,
                name: p.productInfo.name,
                totalSold: p.totalSold,
                revenue: p.revenue,
                image: p.productInfo.images?.[0]
            })),
            recentOrders
        });
    } catch (error) {
        console.error('Dashboard analytics error:', error);
        res.status(500).json({ error: 'Failed to fetch dashboard analytics' });
    }
};

// @desc    Get sales report with time series
// @route   GET /api/analytics/sales-report
// @access  Private
const getSalesReport = async (req, res) => {
    try {
        const { startDate, endDate, groupBy = 'day', vendorId } = req.query;

        const matchFilter = { status: 'delivered' };
        if (startDate || endDate) {
            matchFilter.createdAt = {};
            if (startDate) matchFilter.createdAt.$gte = new Date(startDate);
            if (endDate) matchFilter.createdAt.$lte = new Date(endDate);
        }
        if (vendorId) matchFilter.vendor = vendorId;

        let dateGrouping;
        switch (groupBy) {
            case 'hour':
                dateGrouping = {
                    year: { $year: '$createdAt' },
                    month: { $month: '$createdAt' },
                    day: { $dayOfMonth: '$createdAt' },
                    hour: { $hour: '$createdAt' }
                };
                break;
            case 'week':
                dateGrouping = {
                    year: { $year: '$createdAt' },
                    week: { $week: '$createdAt' }
                };
                break;
            case 'month':
                dateGrouping = {
                    year: { $year: '$createdAt' },
                    month: { $month: '$createdAt' }
                };
                break;
            default:
                dateGrouping = {
                    year: { $year: '$createdAt' },
                    month: { $month: '$createdAt' },
                    day: { $dayOfMonth: '$createdAt' }
                };
        }

        const salesData = await Order.aggregate([
            { $match: matchFilter },
            {
                $group: {
                    _id: dateGrouping,
                    totalRevenue: { $sum: '$totalAmount' },
                    orderCount: { $sum: 1 },
                    averageOrderValue: { $avg: '$totalAmount' }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
        ]);

        res.json({ groupBy, data: salesData });
    } catch (error) {
        console.error('Sales report error:', error);
        res.status(500).json({ error: 'Failed to generate sales report' });
    }
};

// @desc    Get inventory report
// @route   GET /api/analytics/inventory-report
// @access  Private
const getInventoryReport = async (req, res) => {
    try {
        const { vendorId, category, lowStock } = req.query;
        const User = require('../models/User');

        const filter = {};
        if (vendorId) filter.vendor = vendorId;
        if (category) filter.category = category;
        if (lowStock === 'true') {
            filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };
        }

        const products = await Product.find(filter)
            .populate('vendor', 'name')
            .select('name sku stock lowStockThreshold price category images')
            .sort({ stock: 1 });

        const summary = await Product.aggregate([
            { $match: vendorId ? { vendor: vendorId } : {} },
            {
                $group: {
                    _id: null,
                    totalProducts: { $sum: 1 },
                    totalStockValue: { $sum: { $multiply: ['$stock', '$price'] } },
                    lowStockCount: {
                        $sum: { $cond: [{ $lte: ['$stock', '$lowStockThreshold'] }, 1, 0] }
                    },
                    outOfStockCount: {
                        $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] }
                    },
                    totalStockUnits: { $sum: '$stock' }
                }
            }
        ]);

        res.json({
            summary: summary[0] || { totalProducts: 0, totalStockValue: 0, lowStockCount: 0, outOfStockCount: 0, totalStockUnits: 0 },
            products: products.map(p => ({
                id: p._id,
                name: p.name,
                sku: p.sku,
                vendor: p.vendor?.name,
                stock: p.stock,
                lowStockThreshold: p.lowStockThreshold,
                price: p.price,
                category: p.category,
                stockValue: p.stock * p.price,
                status: p.stock === 0 ? 'out_of_stock' : p.stock <= p.lowStockThreshold ? 'low_stock' : 'in_stock',
                image: p.images?.[0]
            }))
        });
    } catch (error) {
        console.error('Inventory report error:', error);
        res.status(500).json({ error: 'Failed to generate inventory report' });
    }
};

// @desc    Get customer analytics
// @route   GET /api/analytics/customer-report
// @access  Private
const getCustomerReport = async (req, res) => {
    try {
        const { startDate, endDate, sortBy = 'totalSpent' } = req.query;
        const User = require('../models/User');

        const dateFilter = {};
        if (startDate || endDate) {
            dateFilter.createdAt = {};
            if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
            if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
        }

        const customerAnalytics = await Order.aggregate([
            { $match: { ...dateFilter, status: 'delivered' } },
            {
                $group: {
                    _id: '$customer',
                    totalOrders: { $sum: 1 },
                    totalSpent: { $sum: '$totalAmount' },
                    averageOrderValue: { $avg: '$totalAmount' },
                    firstOrder: { $min: '$createdAt' },
                    lastOrder: { $max: '$createdAt' }
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'userInfo'
                }
            },
            { $unwind: '$userInfo' },
            { $sort: { [sortBy]: -1 } }
        ]);

        const segments = {
            high_value: customerAnalytics.filter(c => c.totalSpent > 10000).length,
            medium_value: customerAnalytics.filter(c => c.totalSpent >= 1000 && c.totalSpent <= 10000).length,
            low_value: customerAnalytics.filter(c => c.totalSpent < 1000).length
        };

        res.json({ totalCustomers: customerAnalytics.length, segments, customers: customerAnalytics });
    } catch (error) {
        console.error('Customer report error:', error);
        res.status(500).json({ error: 'Failed to generate customer report' });
    }
};

// @desc    Get vendor performance report
// @route   GET /api/analytics/vendor-report
// @access  Private (Admin)
const getVendorReport = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const User = require('../models/User');
        const Vendor = require('../models/Vendor');

        const dateFilter = {};
        if (startDate || endDate) {
            dateFilter.createdAt = {};
            if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
            if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
        }

        const vendorStats = await Order.aggregate([
            { $match: { ...dateFilter, status: 'delivered' } },
            {
                $group: {
                    _id: '$vendor',
                    totalOrders: { $sum: 1 },
                    totalRevenue: { $sum: '$totalAmount' },
                    averageOrderValue: { $avg: '$totalAmount' }
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'vendorInfo'
                }
            },
            { $unwind: '$vendorInfo' },
            { $sort: { totalRevenue: -1 } }
        ]);

        res.json({ totalVendors: vendorStats.length, vendors: vendorStats });
    } catch (error) {
        console.error('Vendor report error:', error);
        res.status(500).json({ error: 'Failed to generate vendor report' });
    }
};

// @desc    Get payment analytics
// @route   GET /api/analytics/payment-analytics
// @access  Private
const getPaymentAnalytics = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const Payment = require('../models/Payment');

        const dateFilter = {};
        if (startDate || endDate) {
            dateFilter.createdAt = {};
            if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
            if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
        }

        const [paymentMethodStats, paymentStatusStats, currencyStats] = await Promise.all([
            Payment.aggregate([
                { $match: dateFilter },
                { $group: { _id: '$paymentMethod', count: { $sum: 1 }, totalAmount: { $sum: '$amount' } } }
            ]),
            Payment.aggregate([
                { $match: dateFilter },
                { $group: { _id: '$status', count: { $sum: 1 }, totalAmount: { $sum: '$amount' } } }
            ]),
            Payment.aggregate([
                { $match: { ...dateFilter, status: 'completed' } },
                { $group: { _id: '$currency', count: { $sum: 1 }, totalAmount: { $sum: '$amount' } } }
            ])
        ]);

        res.json({ paymentMethods: paymentMethodStats, paymentStatus: paymentStatusStats, currencies: currencyStats });
    } catch (error) {
        console.error('Payment analytics error:', error);
        res.status(500).json({ error: 'Failed to generate payment analytics' });
    }
};

// @desc    Export report as CSV
// @route   GET /api/analytics/export-report
// @access  Private
const exportReport = async (req, res) => {
    try {
        const { reportType } = req.query;
        const User = require('../models/User');

        let data, filename;

        switch (reportType) {
            case 'sales':
                const orders = await Order.find({ status: 'delivered' })
                    .populate('customer', 'name email')
                    .populate('vendor', 'name')
                    .sort({ createdAt: -1 });

                data = orders.map(o => ({
                    'Order Number': o.orderNumber,
                    'Date': o.createdAt.toISOString().split('T')[0],
                    'Customer': o.customer?.name,
                    'Vendor': o.vendor?.name,
                    'Total Amount': o.totalAmount,
                    'Currency': o.currency,
                    'Status': o.status
                }));
                filename = `sales-report-${Date.now()}.csv`;
                break;

            case 'inventory':
                const products = await Product.find()
                    .populate('vendor', 'name')
                    .sort({ stock: 1 });

                data = products.map(p => ({
                    'SKU': p.sku,
                    'Product Name': p.name,
                    'Vendor': p.vendor?.name,
                    'Category': p.category,
                    'Stock': p.stock,
                    'Price': p.price,
                    'Stock Value': p.stock * p.price,
                    'Status': p.stock === 0 ? 'Out of Stock' : p.stock <= p.lowStockThreshold ? 'Low Stock' : 'In Stock'
                }));
                filename = `inventory-report-${Date.now()}.csv`;
                break;

            default:
                return res.status(400).json({ error: 'Invalid report type' });
        }

        const csv = convertToCSV(data);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(csv);
    } catch (error) {
        console.error('Export report error:', error);
        res.status(500).json({ error: 'Failed to export report' });
    }
};

function convertToCSV(data) {
    if (data.length === 0) return '';
    const headers = Object.keys(data[0]);
    const csvRows = [
        headers.join(','),
        ...data.map(row =>
            headers.map(header => {
                const value = row[header];
                return typeof value === 'string' && (value.includes(',') || value.includes('"'))
                    ? `"${value.replace(/"/g, '""')}"`
                    : value;
            }).join(',')
        )
    ];
    return csvRows.join('\n');
}

module.exports = {
    getLandedCostAnalytics,
    getVendorScorecard,
    getMarginAnalysis,
    getExceptionDashboard,
    getSalesAnalytics,
    getDashboardAnalytics,
    getSalesReport,
    getInventoryReport,
    getCustomerReport,
    getVendorReport,
    getPaymentAnalytics,
    exportReport
};
