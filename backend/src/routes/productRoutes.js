const express = require('express');
const router = express.Router();
const {
    createProduct,
    getVendorProducts,
    getAllProducts,
    updateProductStatus,
} = require('../controllers/productController');
const {
    addProductReview,
    trackProductView,
    getRecentlyViewed,
    getRecommendations,
    compareProducts,
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public routes (or semi-public)
// We'll use 'protect' optionally for getAllProducts if we want to distinguish admin vs public
// For now, let's make getAllProducts public but filter inside controller, 
// OR simpler: create a separate admin route. Let's stick to the controller logic for now.
// Actually, to check req.user in getAllProducts, we need middleware that doesn't fail if no token.
// For now, let's just protect it for simplicity or assume public = approved.

router.get('/', getAllProducts);
router.get('/recommendations', getRecommendations);
router.get('/recently-viewed', protect, getRecentlyViewed);
router.post('/compare', compareProducts);

// Vendor routes
router.post('/', protect, authorize('vendor'), createProduct);
router.get('/vendor', protect, authorize('vendor'), getVendorProducts);

// Product interaction routes
router.post('/:id/review', protect, addProductReview);
router.post('/:id/view', trackProductView);

// Admin routes
router.put('/:id/status', protect, authorize('admin'), updateProductStatus);

module.exports = router;
