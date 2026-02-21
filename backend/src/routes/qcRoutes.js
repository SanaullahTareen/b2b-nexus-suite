const express = require('express');
const router = express.Router();
const qcController = require('../controllers/qcController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Templates
router.post('/templates', authorize('admin', 'vendor'), qcController.createTemplate);
router.get('/templates', qcController.getTemplates);

// Inspections
router.post('/inspections', authorize('admin', 'vendor'), qcController.createInspection);
router.get('/inspections', qcController.getInspections);
router.get('/inspections/:id', qcController.getInspectionById);

// Checkpoint management
router.put('/inspections/:inspectionId/checkpoints/:checkpointId', qcController.updateCheckpoint);

// Defects
router.post('/inspections/:inspectionId/defects', qcController.addDefect);

// Complete inspection
router.post('/inspections/:inspectionId/complete', qcController.completeInspection);

// Analytics
router.get('/defect-trends', qcController.getDefectTrends);
router.get('/defect-heatmap', qcController.getDefectHeatmap);
router.get('/stats', qcController.getQCStats);

module.exports = router;
