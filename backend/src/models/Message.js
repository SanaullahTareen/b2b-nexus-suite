const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    thread: {
        type: String,
        required: true,
        index: true
    },
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    receiver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    content: {
        type: String,
        required: true
    },
    messageType: {
        type: String,
        enum: ['text', 'file', 'image', 'rfq', 'order', 'contract', 'system'],
        default: 'text'
    },
    attachments: [{
        filename: String,
        url: String,
        fileType: String,
        size: Number
    }],
    relatedEntity: {
        entityType: {
            type: String,
            enum: ['order', 'rfq', 'quote', 'contract', 'shipment', 'dispute']
        },
        entityId: mongoose.Schema.Types.ObjectId
    },
    isRead: {
        type: Boolean,
        default: false
    },
    readAt: Date,
    translation: {
        detectedLanguage: String,
        translations: [{
            language: String,
            content: String
        }]
    },
    disputeContext: {
        isDispute: {
            type: Boolean,
            default: false
        },
        disputeId: mongoose.Schema.Types.ObjectId,
        priority: {
            type: String,
            enum: ['low', 'medium', 'high', 'urgent']
        }
    },
    metadata: {
        platform: String,
        deviceType: String,
        ipAddress: String
    }
}, { timestamps: true });

// Indexes for efficient queries
messageSchema.index({ thread: 1, createdAt: -1 });
messageSchema.index({ sender: 1, receiver: 1 });
messageSchema.index({ 'relatedEntity.entityType': 1, 'relatedEntity.entityId': 1 });

module.exports = mongoose.model('Message', messageSchema);
