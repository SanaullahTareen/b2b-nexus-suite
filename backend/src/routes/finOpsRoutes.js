const express = require('express');
const router = express.Router();
const finOpsController = require('../controllers/finOpsController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Dashboard
router.get('/dashboard', finOpsController.getFinOpsDashboard);

// Working Capital Metrics
router.get('/working-capital', finOpsController.getWorkingCapitalMetrics);
router.post('/working-capital/calculate', finOpsController.calculateMetrics);

// Early Payment Discounts
router.post('/early-payment/generate', authorize('admin', 'vendor'), finOpsController.generateEarlyPaymentOffer);
router.get('/early-payment/offers', finOpsController.getEarlyPaymentOffers);
router.post('/early-payment/accept', finOpsController.acceptEarlyPaymentOffer);
router.put('/early-payment/:offerId/decline', finOpsController.declineEarlyPaymentOffer);

// Cash Flow Forecasting
router.post('/cash-flow/forecast', finOpsController.generateCashFlowForecast);
router.get('/cash-flow/forecasts', finOpsController.getCashFlowForecasts);

// Payment Optimization
router.post('/payment-optimization/analyze', finOpsController.optimizePaymentSchedule);
router.get('/payment-optimization/history', finOpsController.getPaymentOptimizations);

module.exports = router;
