const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    type: {
        type: String,
        enum: [
            'order_placed', 'order_confirmed', 'order_shipped', 'order_delivered',
            'payment_received', 'payment_overdue', 'invoice_generated',
            'rfq_received', 'quote_received', 'quote_accepted',
            'dispute_opened', 'dispute_resolved',
            'message_received', 'mention',
            'price_alert', 'stock_alert', 'product_approved', 'product_rejected',
            'return_requested', 'return_approved',
            'system_announcement', 'account_action'
        ],
        required: true
    },
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    priority: {
        type: String,
        enum: ['low', 'normal', 'high', 'urgent'],
        default: 'normal'
    },
    // Related entity
    relatedEntity: {
        entityType: {
            type: String,
            enum: ['order', 'invoice', 'rfq', 'quote', 'dispute', 'message', 'product', 'return']
        },
        entityId: mongoose.Schema.Types.ObjectId
    },
    // Action button
    actionUrl: String,
    actionLabel: String,

    // Delivery channels
    channels: {
        inApp: {
            type: Boolean,
            default: true
        },
        email: {
            type: Boolean,
            default: false
        },
        sms: {
            type: Boolean,
            default: false
        },
        push: {
            type: Boolean,
            default: false
        }
    },

    // Delivery status
    deliveryStatus: {
        inApp: {
            delivered: Boolean,
            deliveredAt: Date
        },
        email: {
            delivered: Boolean,
            deliveredAt: Date,
            opened: Boolean,
            openedAt: Date
        },
        sms: {
            delivered: Boolean,
            deliveredAt: Date
        },
        push: {
            delivered: Boolean,
            deliveredAt: Date
        }
    },

    // User interaction
    read: {
        type: Boolean,
        default: false
    },
    readAt: Date,
    clicked: {
        type: Boolean,
        default: false
    },
    clickedAt: Date,

    // Metadata
    metadata: {
        type: Map,
        of: String
    },

    expiresAt: Date
}, {
    timestamps: true
});

// Indexes
notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
notificationSchema.index({ 'relatedEntity.entityType': 1, 'relatedEntity.entityId': 1 });

const notificationPreferenceSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    preferences: {
        order_placed: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: false },
            push: { type: Boolean, default: true }
        },
        order_confirmed: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: false },
            push: { type: Boolean, default: true }
        },
        order_shipped: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: true },
            push: { type: Boolean, default: true }
        },
        order_delivered: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: false },
            push: { type: Boolean, default: true }
        },
        payment_received: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: false },
            push: { type: Boolean, default: false }
        },
        payment_overdue: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: true },
            push: { type: Boolean, default: true }
        },
        invoice_generated: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: false },
            push: { type: Boolean, default: false }
        },
        rfq_received: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: false },
            push: { type: Boolean, default: true }
        },
        quote_received: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: false },
            push: { type: Boolean, default: true }
        },
        message_received: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: false },
            sms: { type: Boolean, default: false },
            push: { type: Boolean, default: true }
        },
        price_alert: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: false },
            push: { type: Boolean, default: false }
        },
        stock_alert: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: false },
            push: { type: Boolean, default: false }
        },
        dispute_opened: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: true },
            push: { type: Boolean, default: true }
        },
        system_announcement: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: true },
            sms: { type: Boolean, default: false },
            push: { type: Boolean, default: false }
        }
    },
    // Global settings
    doNotDisturb: {
        enabled: Boolean,
        startTime: String, // "22:00"
        endTime: String    // "08:00"
    },
    emailDigest: {
        enabled: Boolean,
        frequency: {
            type: String,
            enum: ['immediate', 'hourly', 'daily', 'weekly'],
            default: 'daily'
        }
    }
}, {
    timestamps: true
});

const Notification = mongoose.model('Notification', notificationSchema);
const NotificationPreference = mongoose.model('NotificationPreference', notificationPreferenceSchema);

module.exports = { Notification, NotificationPreference };
