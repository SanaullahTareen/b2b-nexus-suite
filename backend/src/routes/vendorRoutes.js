const express = require('express');
const router = express.Router();
const {
    addVendorRating,
    getVendorRatings,
    getVendorPerformance,
    getVendorCommission,
    updateVendorCommission,
    createVendorPayout,
    getVendorPayouts,
    processPayout,
} = require('../controllers/vendorController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/:vendorId/ratings', protect, addVendorRating);
router.get('/:vendorId/ratings', getVendorRatings);
router.get('/:vendorId/performance', protect, getVendorPerformance);
router.get('/:vendorId/commission', protect, authorize('admin'), getVendorCommission);
router.put('/:vendorId/commission', protect, authorize('admin'), updateVendorCommission);
router.post('/:vendorId/payouts', protect, authorize('admin'), createVendorPayout);
router.get('/:vendorId/payouts', protect, getVendorPayouts);
router.put('/payouts/:payoutId/process', protect, authorize('admin'), processPayout);

module.exports = router;
