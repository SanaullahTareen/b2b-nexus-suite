const express = require('express');
const router = express.Router();
const returnController = require('../controllers/returnController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.post('/', authMiddleware, returnController.createReturn);
router.get('/', authMiddleware, returnController.getReturns);
router.get('/:id', authMiddleware, returnController.getReturn);
router.put('/:id/status', authMiddleware, returnController.updateReturnStatus);
router.post('/:id/refund', authMiddleware, returnController.processRefund);

module.exports = router;
