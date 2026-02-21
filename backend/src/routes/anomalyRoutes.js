const express = require('express');
const router = express.Router();
const anomalyController = require('../controllers/anomalyController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Get all anomalies (with filters)
router.get('/', anomalyController.getAnomalies);

// Get anomaly statistics
router.get('/stats', anomalyController.getAnomalyStats);

// Get detection history
router.get('/history', anomalyController.getDetectionHistory);

// Get ML model configurations
router.get('/ml-models', authorize('admin'), anomalyController.getMLModels);

// Create/update ML model configuration
router.post('/ml-models', authorize('admin'), anomalyController.upsertMLModel);

// Get specific anomaly
router.get('/:id', anomalyController.getAnomalyById);

// Detection endpoints
router.post('/detect/price-spike', authorize('admin', 'vendor'), anomalyController.detectPriceSpike);
router.post('/detect/fraud', authorize('admin'), anomalyController.detectFraud);
router.post('/detect/delivery-risk', authorize('admin', 'vendor'), anomalyController.predictDeliveryRisk);

// Investigation management
router.put('/:id/status', authorize('admin'), anomalyController.updateAnomalyStatus);
router.put('/:id/assign', authorize('admin'), anomalyController.assignInvestigation);
router.post('/:id/notes', authorize('admin'), anomalyController.addInvestigationNote);
router.post('/:id/acknowledge', anomalyController.acknowledgeNotification);

module.exports = router;
