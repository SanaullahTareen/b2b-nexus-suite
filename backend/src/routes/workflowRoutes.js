const express = require('express');
const router = express.Router();
const workflowController = require('../controllers/workflowController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Workflow CRUD
router.post('/', authorize('admin', 'vendor'), workflowController.createWorkflow);
router.get('/', workflowController.getWorkflows);
router.get('/:id', workflowController.getWorkflowById);
router.put('/:id', authorize('admin', 'vendor'), workflowController.updateWorkflow);
router.delete('/:id', authorize('admin'), workflowController.deleteWorkflow);

// Workflow execution
router.post('/execute', workflowController.executeWorkflow);
router.get('/executions', workflowController.getExecutions);
router.get('/executions/:id', workflowController.getExecutionById);

// Approval actions
router.post('/executions/:executionId/approve', workflowController.approveExecution);
router.post('/executions/:executionId/reject', workflowController.rejectExecution);
router.post('/executions/:executionId/cancel', workflowController.cancelExecution);

// Statistics
router.get('/:workflowId/stats', workflowController.getWorkflowStats);

// Templates
router.get('/templates/list', workflowController.getTemplates);
router.post('/templates/:templateId/create', workflowController.createFromTemplate);

// Publish workflow
router.post('/:id/publish', authorize('admin', 'vendor'), workflowController.publishWorkflow);

module.exports = router;
