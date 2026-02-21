const express = require('express');
const router = express.Router();
const {
    validateCoupon,
    getActiveCoupons,
    createCoupon,
} = require('../controllers/couponController');
const { protect } = require('../middleware/authMiddleware');

router.post('/validate', protect, validateCoupon);
router.get('/active', getActiveCoupons);
router.post('/', protect, createCoupon);

module.exports = router;
