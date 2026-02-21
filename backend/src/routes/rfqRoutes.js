const express = require('express');
const router = express.Router();
const {
    createRFQ,
    getRFQs,
    getRFQById,
    updateRFQ,
    closeRFQ,
    submitQuote,
    compareQuotes
} = require('../controllers/rfqController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Customer routes
router.post('/', protect, authorize('customer', 'admin'), createRFQ);
router.get('/', protect, getRFQs);
router.get('/:id', protect, getRFQById);
router.put('/:id', protect, authorize('customer', 'admin'), updateRFQ);
router.put('/:id/close', protect, authorize('customer', 'admin'), closeRFQ);
router.get('/:id/compare', protect, authorize('customer', 'admin'), compareQuotes);

// Vendor routes
router.post('/:id/quote', protect, authorize('vendor'), submitQuote);

module.exports = router;
