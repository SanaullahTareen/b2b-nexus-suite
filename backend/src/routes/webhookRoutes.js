// Webhook routes
const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');
const { protect } = require('../middleware/authMiddleware');

/**
 * @swagger
 * /api/webhooks:
 *   post:
 *     summary: Create a new webhook
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - url
 *               - events
 *             properties:
 *               name:
 *                 type: string
 *               url:
 *                 type: string
 *               events:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Webhook created successfully
 */
router.post('/', protect, webhookController.createWebhook);

/**
 * @swagger
 * /api/webhooks:
 *   get:
 *     summary: Get all webhooks for authenticated user
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of webhooks
 */
router.get('/', protect, webhookController.getWebhooks);

/**
 * @swagger
 * /api/webhooks/{id}:
 *   get:
 *     summary: Get single webhook
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Webhook details
 *       404:
 *         description: Webhook not found
 */
router.get('/:id', protect, webhookController.getWebhook);

/**
 * @swagger
 * /api/webhooks/{id}:
 *   put:
 *     summary: Update webhook
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Webhook updated successfully
 */
router.put('/:id', protect, webhookController.updateWebhook);

/**
 * @swagger
 * /api/webhooks/{id}:
 *   delete:
 *     summary: Delete webhook
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Webhook deleted successfully
 */
router.delete('/:id', protect, webhookController.deleteWebhook);

// Toggle webhook active status
router.patch('/:id/toggle', protect, webhookController.toggleWebhook);

// Get webhook logs
router.get('/:id/logs', protect, webhookController.getWebhookLogs);

// Regenerate webhook secret
router.post('/:id/regenerate-secret', protect, webhookController.regenerateSecret);

// Test webhook
router.post('/:id/test', protect, webhookController.testWebhook);

module.exports = router;
