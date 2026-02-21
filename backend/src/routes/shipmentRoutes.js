const express = require('express');
const router = express.Router();
const {
    createShipment,
    getShipments,
    getShipmentByTracking,
    addMilestone,
    updateQC,
    reportIssue,
    getShipmentAnalytics
} = require('../controllers/shipmentController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/', protect, authorize('vendor', 'admin'), createShipment);
router.get('/', protect, getShipments);
router.get('/analytics', protect, authorize('vendor', 'admin'), getShipmentAnalytics);
router.get('/:trackingNumber', protect, getShipmentByTracking);
router.post('/:id/milestone', protect, authorize('vendor', 'admin'), addMilestone);
router.put('/:id/qc', protect, authorize('vendor', 'admin'), updateQC);
router.post('/:id/issue', protect, reportIssue);

module.exports = router;
