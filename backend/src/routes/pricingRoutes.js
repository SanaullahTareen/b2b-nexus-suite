const express = require('express');
const router = express.Router();
const {
    createPricingRule,
    getPricingRules,
    calculatePrice,
    updatePricingRule,
    approvePricingRule,
    deletePricingRule
} = require('../controllers/pricingController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public/Customer routes
router.post('/calculate', protect, calculatePrice);

// Vendor routes
router.post('/rules', protect, authorize('vendor', 'admin'), createPricingRule);
router.get('/rules', protect, getPricingRules);
router.put('/rules/:id', protect, authorize('vendor', 'admin'), updatePricingRule);
router.delete('/rules/:id', protect, authorize('vendor', 'admin'), deletePricingRule);

// Admin/Manager approval routes
router.put('/rules/:id/approve', protect, authorize('admin'), approvePricingRule);

module.exports = router;
