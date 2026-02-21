const express = require('express');
const router = express.Router();
const {
    addCustomerNote,
    getCustomerNotes,
    getCustomerProfile,
    getPurchaseHistory,
    createCustomerSegment,
    getCustomerSegments,
} = require('../controllers/crmController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/customers/:customerId/notes', protect, authorize('vendor', 'admin'), addCustomerNote);
router.get('/customers/:customerId/notes', protect, authorize('vendor', 'admin'), getCustomerNotes);
router.get('/customers/:customerId/profile', protect, authorize('vendor', 'admin'), getCustomerProfile);
router.get('/customers/:customerId/purchases', protect, authorize('vendor', 'admin'), getPurchaseHistory);
router.post('/segments', protect, authorize('admin'), createCustomerSegment);
router.get('/segments', protect, authorize('admin'), getCustomerSegments);

module.exports = router;
