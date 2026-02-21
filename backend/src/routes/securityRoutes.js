const express = require('express');
const router = express.Router();
const {
    sendEmailVerification,
    verifyEmail,
    forgotPassword,
    resetPassword,
    enable2FA,
    verify2FA,
    disable2FA,
    getActivityLogs,
    exportUserData,
    deleteAccount,
} = require('../controllers/securityController');
const { protect } = require('../middleware/authMiddleware');

router.post('/send-verification', protect, sendEmailVerification);
router.post('/verify-email/:token', verifyEmail);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);
router.post('/2fa/enable', protect, enable2FA);
router.post('/2fa/verify', protect, verify2FA);
router.post('/2fa/disable', protect, disable2FA);
router.get('/activity-logs', protect, getActivityLogs);
router.get('/export-data', protect, exportUserData);
router.delete('/delete-account', protect, deleteAccount);

module.exports = router;
