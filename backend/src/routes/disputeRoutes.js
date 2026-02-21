const express = require('express');
const router = express.Router();
const {
    createDispute,
    getDisputes,
    getDisputeById,
    updateDisputeStatus,
    addEvidence,
    resolveDispute,
    escalateDispute
} = require('../controllers/disputeController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/', protect, createDispute);
router.get('/', protect, getDisputes);
router.get('/:id', protect, getDisputeById);
router.put('/:id/status', protect, authorize('admin'), updateDisputeStatus);
router.post('/:id/evidence', protect, addEvidence);
router.put('/:id/resolve', protect, authorize('admin'), resolveDispute);
router.put('/:id/escalate', protect, authorize('admin'), escalateDispute);

module.exports = router;
