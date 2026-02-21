const express = require('express');
const router = express.Router();
const paymentMethodController = require('../controllers/paymentMethodController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/', paymentMethodController.getPaymentMethods);
router.get('/:id', paymentMethodController.getPaymentMethod);
router.post('/', paymentMethodController.addPaymentMethod);
router.put('/:id', paymentMethodController.updatePaymentMethod);
router.delete('/:id', paymentMethodController.deletePaymentMethod);
router.patch('/:id/set-default', paymentMethodController.setDefaultPaymentMethod);
router.post('/:id/verify', paymentMethodController.verifyPaymentMethod);

module.exports = router;
