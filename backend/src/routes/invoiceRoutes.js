const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoiceController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/', invoiceController.getInvoices);
router.get('/tax-report', invoiceController.getTaxReport);
router.get('/:id', invoiceController.getInvoice);
router.post('/generate', invoiceController.generateInvoice);
router.post('/:id/payment', invoiceController.recordPayment);
router.post('/:id/credit-note', invoiceController.createCreditNote);
router.post('/:id/reminder', invoiceController.sendReminder);
router.post('/validate-exemption', invoiceController.validateTaxExemption);

module.exports = router;
