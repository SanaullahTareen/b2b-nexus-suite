const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { exportLimiter } = require('../middleware/rateLimitMiddleware');

// Existing routes
router.get('/landed-cost', protect, authorize('admin', 'customer'), getLandedCostAnalytics);
router.get('/vendor-scorecard/:vendorId', protect, getVendorScorecard);
router.get('/margin-analysis', protect, authorize('vendor', 'admin'), getMarginAnalysis);
router.get('/exceptions', protect, authorize('admin'), getExceptionDashboard);
router.get('/sales', protect, getSalesAnalytics);

// New advanced analytics routes
router.get('/dashboard', protect, getDashboardAnalytics);
router.get('/sales-report', protect, getSalesReport);
router.get('/inventory-report', protect, getInventoryReport);
router.get('/customer-report', protect, authorize('admin', 'vendor'), getCustomerReport);
router.get('/vendor-report', protect, authorize('admin'), getVendorReport);
router.get('/payment-analytics', protect, authorize('admin', 'vendor'), getPaymentAnalytics);
router.get('/export-report', protect, exportLimiter, exportReport);

module.exports = router;
