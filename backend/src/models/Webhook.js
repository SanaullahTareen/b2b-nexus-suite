// Webhook management system
const mongoose = require('mongoose');
const axios = require('axios');

const webhookSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    url: {
        type: String,
        required: true,
    },
    events: [{
        type: String,
        enum: [
            'order.created',
            'order.updated',
            'order.cancelled',
            'order.completed',
            'payment.success',
            'payment.failed',
            'product.created',
            'product.updated',
            'product.deleted',
            'shipment.created',
            'shipment.updated',
            'shipment.delivered',
            'rfq.created',
            'rfq.responded',
            'quote.created',
            'quote.accepted',
            'quote.rejected',
            'user.registered',
            'vendor.verified',
        ],
        required: true,
    }],
    isActive: {
        type: Boolean,
        default: true,
    },
    secret: {
        type: String,
        required: true,
    },
    retryAttempts: {
        type: Number,
        default: 3,
    },
    timeout: {
        type: Number,
        default: 5000,
    },
    lastTriggered: Date,
    successCount: {
        type: Number,
        default: 0,
    },
    failureCount: {
        type: Number,
        default: 0,
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
}, { timestamps: true });

const Webhook = mongoose.model('Webhook', webhookSchema);

// Webhook event log schema
const webhookLogSchema = new mongoose.Schema({
    webhook: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Webhook',
        required: true,
    },
    event: {
        type: String,
        required: true,
    },
    payload: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
    },
    response: {
        status: Number,
        data: mongoose.Schema.Types.Mixed,
    },
    success: {
        type: Boolean,
        required: true,
    },
    error: String,
    attemptNumber: {
        type: Number,
        default: 1,
    },
    duration: Number, // in milliseconds
}, { timestamps: true });

const WebhookLog = mongoose.model('WebhookLog', webhookLogSchema);

// Webhook service
class WebhookService {
    async trigger(event, payload) {
        const webhooks = await Webhook.find({
            events: event,
            isActive: true,
        });

        const promises = webhooks.map(webhook => this.sendWebhook(webhook, event, payload));
        await Promise.allSettled(promises);
    }

    async sendWebhook(webhook, event, payload, attemptNumber = 1) {
        const startTime = Date.now();

        try {
            const crypto = require('crypto');
            const signature = crypto
                .createHmac('sha256', webhook.secret)
                .update(JSON.stringify(payload))
                .digest('hex');

            const response = await axios.post(
                webhook.url,
                {
                    event,
                    payload,
                    timestamp: new Date().toISOString(),
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Webhook-Signature': signature,
                        'X-Webhook-Event': event,
                    },
                    timeout: webhook.timeout,
                }
            );

            const duration = Date.now() - startTime;

            // Log success
            await WebhookLog.create({
                webhook: webhook._id,
                event,
                payload,
                response: {
                    status: response.status,
                    data: response.data,
                },
                success: true,
                attemptNumber,
                duration,
            });

            // Update webhook stats
            await Webhook.findByIdAndUpdate(webhook._id, {
                lastTriggered: new Date(),
                $inc: { successCount: 1 },
            });

            return { success: true };
        } catch (error) {
            const duration = Date.now() - startTime;

            // Log failure
            await WebhookLog.create({
                webhook: webhook._id,
                event,
                payload,
                response: error.response ? {
                    status: error.response.status,
                    data: error.response.data,
                } : null,
                success: false,
                error: error.message,
                attemptNumber,
                duration,
            });

            // Retry if attempts remaining
            if (attemptNumber < webhook.retryAttempts) {
                const delay = Math.pow(2, attemptNumber) * 1000; // Exponential backoff
                await new Promise(resolve => setTimeout(resolve, delay));
                return this.sendWebhook(webhook, event, payload, attemptNumber + 1);
            }

            // Update webhook stats
            await Webhook.findByIdAndUpdate(webhook._id, {
                lastTriggered: new Date(),
                $inc: { failureCount: 1 },
            });

            return { success: false, error: error.message };
        }
    }
}

module.exports = {
    Webhook,
    WebhookLog,
    webhookService: new WebhookService(),
};
