const express = require('express');
const router = express.Router();
const systemController = require('../controllers/systemController');
const authMiddleware = require('../middleware/authMiddleware');

// All routes require admin authentication
router.use(authMiddleware);

// Feature Flags
router.get('/feature-flags', systemController.getAllFeatureFlags);
router.post('/feature-flags', systemController.createFeatureFlag);
router.put('/feature-flags/:id', systemController.updateFeatureFlag);
router.delete('/feature-flags/:id', systemController.deleteFeatureFlag);
router.get('/feature-flags/:key/check', systemController.checkFeatureFlag);

// System Policies
router.get('/policies', systemController.getAllPolicies);
router.get('/policies/:key', systemController.getPolicy);
router.post('/policies', systemController.createPolicy);
router.put('/policies/:key', systemController.updatePolicy);
router.post('/policies/:key/approve', systemController.approvePolicy);

// Maintenance Mode
router.get('/maintenance', systemController.getMaintenanceMode);
router.put('/maintenance', systemController.updateMaintenanceMode);

// System Health
router.get('/health', systemController.getSystemHealth);
router.get('/health/history', systemController.getSystemHealthHistory);
router.post('/health', systemController.recordSystemHealth);

// System Metrics
router.get('/metrics', systemController.getSystemMetrics);

module.exports = router;
