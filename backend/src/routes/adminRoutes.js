const express = require('express');
const router = express.Router();
const {
    getDashboardStats,
    getAllUsers,
    updateUserStatus,
    verifyVendor,
    getAllOrders,
    getAllProductsAdmin,
    bulkProductAction,
    getSystemSettings,
    updateSystemSettings,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All routes require admin access
router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/users', getAllUsers);
router.put('/users/:userId/status', updateUserStatus);
router.put('/users/:userId/verify', verifyVendor);
router.get('/orders', getAllOrders);
router.get('/products', getAllProductsAdmin);
router.put('/products/bulk-action', bulkProductAction);
router.get('/settings', getSystemSettings);
router.put('/settings', updateSystemSettings);

module.exports = router;
