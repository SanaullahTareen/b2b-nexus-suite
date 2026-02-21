const express = require('express');
const router = express.Router();
const {
    createPaymentIntent,
    confirmPayment,
    getPaymentHistory,
    getCreditLimit,
    processCODPayment,
    processPaymentWithTerms,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

router.post('/create-intent', protect, createPaymentIntent);
router.post('/:id/confirm', protect, confirmPayment);
router.get('/history', protect, getPaymentHistory);
router.get('/credit-limit', protect, getCreditLimit);
router.post('/cod', protect, processCODPayment);
router.post('/terms', protect, processPaymentWithTerms);

module.exports = router;
