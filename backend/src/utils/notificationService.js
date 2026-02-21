// Notification service for sending notifications across channels

const { Notification, NotificationPreference } = require('../models/Notification');

class NotificationService {
    /**
     * Send notification to user
     * @param {Object} params - Notification parameters
     */
    async send(params) {
        const {
            recipient,
            type,
            title,
            message,
            priority = 'normal',
            relatedEntity,
            actionUrl,
            actionLabel,
            metadata,
            expiresAt
        } = params;

        try {
            // Get user preferences
            const prefs = await this.getUserPreferences(recipient);
            const typePrefs = prefs.preferences[type] || {};

            // Determine channels based on preferences
            const channels = {
                inApp: typePrefs.inApp !== false,
                email: typePrefs.email === true,
                sms: typePrefs.sms === true,
                push: typePrefs.push === true
            };

            // Check do not disturb
            if (this.isDoNotDisturbActive(prefs)) {
                // Only send urgent notifications during DND
                if (priority !== 'urgent') {
                    channels.email = false;
                    channels.sms = false;
                    channels.push = false;
                }
            }

            // Create notification record
            const notification = new Notification({
                recipient,
                type,
                title,
                message,
                priority,
                relatedEntity,
                actionUrl,
                actionLabel,
                channels,
                metadata,
                expiresAt
            });

            await notification.save();

            // Deliver via channels
            const deliveryPromises = [];

            if (channels.email) {
                deliveryPromises.push(this.sendEmail(notification));
            }

            if (channels.sms) {
                deliveryPromises.push(this.sendSMS(notification));
            }

            if (channels.push) {
                deliveryPromises.push(this.sendPush(notification));
            }

            // In-app is always recorded in DB
            notification.deliveryStatus.inApp = {
                delivered: true,
                deliveredAt: new Date()
            };

            await Promise.allSettled(deliveryPromises);
            await notification.save();

            return notification;
        } catch (error) {
            console.error('Failed to send notification:', error);
            throw error;
        }
    }

    /**
     * Send bulk notifications
     * @param {Array} recipients - Array of user IDs
     * @param {Object} notificationData - Notification template
     */
    async sendBulk(recipients, notificationData) {
        const notifications = recipients.map(recipient =>
            this.send({ ...notificationData, recipient })
        );

        return Promise.allSettled(notifications);
    }

    /**
     * Send email notification
     */
    async sendEmail(notification) {
        try {
            // In production, integrate with email service (SendGrid, AWS SES, etc.)
            // For now, just log
            console.log(`Sending email notification: ${notification.title} to ${notification.recipient}`);

            // Example integration:
            // await emailProvider.send({
            //     to: notification.recipient.email,
            //     subject: notification.title,
            //     template: `notification_${notification.type}`,
            //     data: {
            //         message: notification.message,
            //         actionUrl: notification.actionUrl,
            //         actionLabel: notification.actionLabel
            //     }
            // });

            notification.deliveryStatus.email = {
                delivered: true,
                deliveredAt: new Date()
            };
        } catch (error) {
            console.error('Email delivery failed:', error);
            notification.deliveryStatus.email = {
                delivered: false,
                deliveredAt: new Date()
            };
        }
    }

    /**
     * Send SMS notification
     */
    async sendSMS(notification) {
        try {
            // In production, integrate with SMS service (Twilio, AWS SNS, etc.)
            console.log(`Sending SMS notification: ${notification.title} to ${notification.recipient}`);

            // Example integration:
            // await smsProvider.send({
            //     to: notification.recipient.phone,
            //     body: `${notification.title}: ${notification.message}`,
            //     from: process.env.SMS_FROM_NUMBER
            // });

            notification.deliveryStatus.sms = {
                delivered: true,
                deliveredAt: new Date()
            };
        } catch (error) {
            console.error('SMS delivery failed:', error);
            notification.deliveryStatus.sms = {
                delivered: false,
                deliveredAt: new Date()
            };
        }
    }

    /**
     * Send push notification
     */
    async sendPush(notification) {
        try {
            // In production, integrate with push service (FCM, APNs, OneSignal, etc.)
            console.log(`Sending push notification: ${notification.title} to ${notification.recipient}`);

            // Example integration:
            // await pushProvider.send({
            //     userId: notification.recipient,
            //     title: notification.title,
            //     body: notification.message,
            //     data: {
            //         url: notification.actionUrl,
            //         notificationId: notification._id
            //     }
            // });

            notification.deliveryStatus.push = {
                delivered: true,
                deliveredAt: new Date()
            };
        } catch (error) {
            console.error('Push delivery failed:', error);
            notification.deliveryStatus.push = {
                delivered: false,
                deliveredAt: new Date()
            };
        }
    }

    /**
     * Get user notification preferences
     */
    async getUserPreferences(userId) {
        let prefs = await NotificationPreference.findOne({ user: userId });

        if (!prefs) {
            // Create default preferences
            prefs = new NotificationPreference({ user: userId });
            await prefs.save();
        }

        return prefs;
    }

    /**
     * Check if do not disturb is active
     */
    isDoNotDisturbActive(prefs) {
        if (!prefs.doNotDisturb?.enabled) {
            return false;
        }

        const now = new Date();
        const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        const { startTime, endTime } = prefs.doNotDisturb;

        if (startTime > endTime) {
            // Crosses midnight
            return currentTime >= startTime || currentTime <= endTime;
        } else {
            return currentTime >= startTime && currentTime <= endTime;
        }
    }

    /**
     * Send notification templates for common events
     */
    async notifyOrderPlaced(order) {
        // Notify vendor
        await this.send({
            recipient: order.vendor,
            type: 'order_placed',
            title: 'New Order Received',
            message: `You received a new order #${order.orderNumber} for ${order.currency} ${order.total}`,
            priority: 'high',
            relatedEntity: {
                entityType: 'order',
                entityId: order._id
            },
            actionUrl: `/vendor/orders/${order._id}`,
            actionLabel: 'View Order'
        });

        // Notify customer
        await this.send({
            recipient: order.customer,
            type: 'order_placed',
            title: 'Order Confirmed',
            message: `Your order #${order.orderNumber} has been placed successfully`,
            priority: 'normal',
            relatedEntity: {
                entityType: 'order',
                entityId: order._id
            },
            actionUrl: `/customer/orders/${order._id}`,
            actionLabel: 'View Order'
        });
    }

    async notifyOrderShipped(order, trackingNumber) {
        await this.send({
            recipient: order.customer,
            type: 'order_shipped',
            title: 'Order Shipped',
            message: `Your order #${order.orderNumber} has been shipped. Tracking: ${trackingNumber}`,
            priority: 'normal',
            relatedEntity: {
                entityType: 'order',
                entityId: order._id
            },
            actionUrl: `/customer/orders/${order._id}`,
            actionLabel: 'Track Shipment'
        });
    }

    async notifyPaymentOverdue(invoice) {
        await this.send({
            recipient: invoice.buyer,
            type: 'payment_overdue',
            title: 'Payment Overdue',
            message: `Invoice #${invoice.invoiceNumber} is overdue. Amount: ${invoice.currency} ${invoice.total}`,
            priority: 'high',
            relatedEntity: {
                entityType: 'invoice',
                entityId: invoice._id
            },
            actionUrl: `/customer/invoices/${invoice._id}`,
            actionLabel: 'Pay Now'
        });
    }

    async notifyRFQReceived(rfq) {
        await this.send({
            recipient: rfq.vendor,
            type: 'rfq_received',
            title: 'New RFQ Received',
            message: `You received a new quote request for ${rfq.items.length} items`,
            priority: 'high',
            relatedEntity: {
                entityType: 'rfq',
                entityId: rfq._id
            },
            actionUrl: `/vendor/rfqs/${rfq._id}`,
            actionLabel: 'Submit Quote'
        });
    }

    async notifyDisputeOpened(dispute) {
        // Notify vendor
        await this.send({
            recipient: dispute.respondent,
            type: 'dispute_opened',
            title: 'Dispute Opened',
            message: `A dispute has been opened for order #${dispute.order.orderNumber}`,
            priority: 'urgent',
            relatedEntity: {
                entityType: 'dispute',
                entityId: dispute._id
            },
            actionUrl: `/vendor/disputes/${dispute._id}`,
            actionLabel: 'View Dispute'
        });
    }

    async notifyMessageReceived(message, sender) {
        await this.send({
            recipient: message.recipient,
            type: 'message_received',
            title: `New message from ${sender.name}`,
            message: message.content.substring(0, 100),
            priority: 'normal',
            relatedEntity: {
                entityType: 'message',
                entityId: message._id
            },
            actionUrl: `/chat/${message.conversationId}`,
            actionLabel: 'Reply'
        });
    }

    async notifyPriceAlert(user, product, oldPrice, newPrice) {
        await this.send({
            recipient: user,
            type: 'price_alert',
            title: 'Price Drop Alert',
            message: `${product.name} price dropped from ${oldPrice} to ${newPrice}`,
            priority: 'normal',
            relatedEntity: {
                entityType: 'product',
                entityId: product._id
            },
            actionUrl: `/shop/products/${product._id}`,
            actionLabel: 'View Product'
        });
    }
}

module.exports = new NotificationService();
