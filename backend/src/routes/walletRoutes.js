const express = require('express');
const router = express.Router();
const {
    getMyWallet,
    requestWithdrawal,
    getAllWallets,
    getPendingWithdrawals,
    processWithdrawal,
} = require('../controllers/walletController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', protect, authorize('vendor'), getMyWallet);
router.post('/withdraw', protect, authorize('vendor'), requestWithdrawal);

// Admin routes
router.get('/admin', protect, authorize('admin'), getAllWallets);
router.get('/withdrawals', protect, authorize('admin'), getPendingWithdrawals);
router.put('/withdrawals/:id', protect, authorize('admin'), processWithdrawal);

module.exports = router;
