const express = require('express');
const router = express.Router();
const {
    createContract,
    getContracts,
    getContractById,
    updateContract,
    signContract,
    getContractRenewals,
    terminateContract
} = require('../controllers/contractController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/', protect, authorize('admin', 'customer'), createContract);
router.get('/', protect, getContracts);
router.get('/renewals', protect, getContractRenewals);
router.get('/:id', protect, getContractById);
router.put('/:id', protect, updateContract);
router.post('/:id/sign', protect, signContract);
router.put('/:id/terminate', protect, terminateContract);

module.exports = router;
