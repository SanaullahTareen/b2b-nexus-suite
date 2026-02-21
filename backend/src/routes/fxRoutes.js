const express = require('express');
const router = express.Router();
const fxController = require('../controllers/fxController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

// FX Rate Management
router.post('/lock-rate', fxController.lockFxRate);
router.get('/contracts', fxController.getFxContracts);
router.get('/rates', fxController.getCurrentRates);

// Exposure Analysis
router.get('/exposure/analyze', fxController.analyzeCurrencyExposure);

// Transactions
router.post('/transactions', fxController.executeFxTransaction);

// Settings
router.get('/settings', fxController.getCurrencySettings);
router.put('/settings', authorize('admin', 'vendor'), fxController.updateCurrencySettings);

module.exports = router;
