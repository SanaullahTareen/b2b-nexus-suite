// Webhook controller for managing webhooks
const { Webhook, WebhookLog } = require('../models/Webhook');
const crypto = require('crypto');

// Create webhook
exports.createWebhook = async (req, res) => {
    try {
        const { name, url, events } = req.body;
        const userId = req.user.id;

        // Generate secret for webhook signature
        const secret = crypto.randomBytes(32).toString('hex');

        const webhook = await Webhook.create({
            name,
            url,
            events,
            secret,
            createdBy: userId,
        });

        res.status(201).json({
            message: 'Webhook created successfully',
            webhook,
            secret, // Return secret only once during creation
        });
    } catch (error) {
        console.error('Create webhook error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get user's webhooks
exports.getWebhooks = async (req, res) => {
    try {
        const userId = req.user.id;

        const webhooks = await Webhook.find({ createdBy: userId })
            .select('-secret') // Don't expose secret
            .sort({ createdAt: -1 });

        res.json({ webhooks });
    } catch (error) {
        console.error('Get webhooks error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get single webhook
exports.getWebhook = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const webhook = await Webhook.findOne({
            _id: id,
            createdBy: userId,
        }).select('-secret');

        if (!webhook) {
            return res.status(404).json({ message: 'Webhook not found' });
        }

        res.json({ webhook });
    } catch (error) {
        console.error('Get webhook error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Update webhook
exports.updateWebhook = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const updates = req.body;

        // Don't allow updating secret or createdBy
        delete updates.secret;
        delete updates.createdBy;

        const webhook = await Webhook.findOneAndUpdate(
            { _id: id, createdBy: userId },
            updates,
            { new: true }
        ).select('-secret');

        if (!webhook) {
            return res.status(404).json({ message: 'Webhook not found' });
        }

        res.json({ message: 'Webhook updated successfully', webhook });
    } catch (error) {
        console.error('Update webhook error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Delete webhook
exports.deleteWebhook = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const webhook = await Webhook.findOneAndDelete({
            _id: id,
            createdBy: userId,
        });

        if (!webhook) {
            return res.status(404).json({ message: 'Webhook not found' });
        }

        // Also delete related logs
        await WebhookLog.deleteMany({ webhook: id });

        res.json({ message: 'Webhook deleted successfully' });
    } catch (error) {
        console.error('Delete webhook error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Toggle webhook active status
exports.toggleWebhook = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const webhook = await Webhook.findOne({ _id: id, createdBy: userId });

        if (!webhook) {
            return res.status(404).json({ message: 'Webhook not found' });
        }

        webhook.isActive = !webhook.isActive;
        await webhook.save();

        res.json({
            message: `Webhook ${webhook.isActive ? 'activated' : 'deactivated'} successfully`,
            webhook,
        });
    } catch (error) {
        console.error('Toggle webhook error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get webhook logs
exports.getWebhookLogs = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const { page = 1, limit = 50 } = req.query;

        // Verify webhook belongs to user
        const webhook = await Webhook.findOne({ _id: id, createdBy: userId });
        if (!webhook) {
            return res.status(404).json({ message: 'Webhook not found' });
        }

        const logs = await WebhookLog.find({ webhook: id })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await WebhookLog.countDocuments({ webhook: id });

        res.json({
            logs,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / limit),
                totalLogs: total,
            },
        });
    } catch (error) {
        console.error('Get webhook logs error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Regenerate webhook secret
exports.regenerateSecret = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const newSecret = crypto.randomBytes(32).toString('hex');

        const webhook = await Webhook.findOneAndUpdate(
            { _id: id, createdBy: userId },
            { secret: newSecret },
            { new: true }
        );

        if (!webhook) {
            return res.status(404).json({ message: 'Webhook not found' });
        }

        res.json({
            message: 'Secret regenerated successfully',
            secret: newSecret,
        });
    } catch (error) {
        console.error('Regenerate secret error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Test webhook
exports.testWebhook = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const webhook = await Webhook.findOne({ _id: id, createdBy: userId });
        if (!webhook) {
            return res.status(404).json({ message: 'Webhook not found' });
        }

        const { webhookService } = require('../models/Webhook');

        const testPayload = {
            test: true,
            message: 'This is a test webhook',
            timestamp: new Date().toISOString(),
        };

        const result = await webhookService.sendWebhook(webhook, 'test.webhook', testPayload);

        res.json({
            message: 'Test webhook sent',
            result,
        });
    } catch (error) {
        console.error('Test webhook error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
