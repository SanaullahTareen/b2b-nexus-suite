const express = require('express');
const router = express.Router();
const sustainabilityController = require('../controllers/sustainabilityController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

// Dashboard
router.get('/dashboard', sustainabilityController.getDashboard);

// Sustainability Metrics
router.post('/metrics', authorize('admin', 'vendor'), sustainabilityController.createMetrics);
router.get('/metrics', sustainabilityController.getMetrics);

// Carbon Footprint
router.post('/carbon/calculate', sustainabilityController.calculateCarbon);
router.get('/carbon/calculations', sustainabilityController.getCarbonCalculations);

// Supplier ESG
router.post('/supplier-esg/assess', authorize('admin'), sustainabilityController.assessSupplierEsg);
router.get('/supplier-esg', sustainabilityController.getSupplierEsgScores);

// Green Logistics
router.get('/green-routes', sustainabilityController.getGreenRoutes);

module.exports = router;
