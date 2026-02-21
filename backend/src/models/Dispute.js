const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema({
    disputeNumber: {
        type: String,
        unique: true
    },
    relatedEntity: {
        entityType: {
            type: String,
            enum: ['order', 'shipment', 'contract', 'payment', 'quality'],
            required: true
        },
        entityId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        }
    },
    raisedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    againstParty: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    category: {
        type: String,
        enum: ['quality', 'delivery', 'payment', 'contract_breach', 'pricing', 'other'],
        required: true
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'medium'
    },
    status: {
        type: String,
        enum: ['open', 'under_review', 'awaiting_response', 'escalated', 'resolved', 'closed'],
        default: 'open'
    },
    evidence: [{
        type: {
            type: String,
            enum: ['document', 'image', 'email', 'chat_log', 'other']
        },
        filename: String,
        url: String,
        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        uploadedAt: {
            type: Date,
            default: Date.now
        },
        description: String
    }],
    timeline: [{
        action: String,
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        timestamp: {
            type: Date,
            default: Date.now
        },
        notes: String
    }],
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    resolution: {
        resolvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        resolvedAt: Date,
        resolutionType: {
            type: String,
            enum: ['refund', 'replacement', 'discount', 'contract_amendment', 'no_action', 'other']
        },
        summary: String,
        compensationAmount: Number
    },
    escalation: {
        isEscalated: {
            type: Boolean,
            default: false
        },
        escalatedAt: Date,
        escalatedTo: String,
        reason: String
    },
    involvedParties: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        role: {
            type: String,
            enum: ['complainant', 'respondent', 'mediator', 'admin', 'witness']
        }
    }]
}, { timestamps: true });

// Auto-generate dispute number
disputeSchema.pre('save', async function (next) {
    if (!this.disputeNumber) {
        const count = await mongoose.model('Dispute').countDocuments();
        this.disputeNumber = `DSP-${Date.now()}-${(count + 1).toString().padStart(5, '0')}`;
    }
    next();
});

// Indexes (disputeNumber already has unique index from schema)
disputeSchema.index({ raisedBy: 1, status: 1 });
disputeSchema.index({ 'relatedEntity.entityType': 1, 'relatedEntity.entityId': 1 });

module.exports = mongoose.model('Dispute', disputeSchema);
