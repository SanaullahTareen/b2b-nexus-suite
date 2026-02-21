const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
    entity: {
        type: String,
        required: true,
        enum: ['user', 'product', 'order', 'rfq', 'quote', 'contract', 'pricing', 'shipment', 'payment', 'setting']
    },
    entityId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    action: {
        type: String,
        required: true,
        enum: ['create', 'read', 'update', 'delete', 'approve', 'reject', 'login', 'logout', 'export', 'import']
    },
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    actorRole: String,
    actorIp: String,
    actorDevice: String,

    // Change tracking
    changes: {
        before: mongoose.Schema.Types.Mixed,
        after: mongoose.Schema.Types.Mixed,
        changedFields: [String]
    },

    // Context
    context: {
        module: String, // dashboard, rfq, orders, etc.
        page: String,
        endpoint: String,
        method: String, // GET, POST, PUT, DELETE
        userAgent: String
    },

    // Criticality
    severity: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
        default: 'low'
    },

    // Compliance flags
    compliance: {
        requiresReview: Boolean,
        dataProtection: Boolean, // GDPR, CCPA related
        financial: Boolean, // SOX, accounting
        security: Boolean
    },

    description: String,
    metadata: mongoose.Schema.Types.Mixed,

    // Geolocation
    location: {
        country: String,
        city: String,
        coordinates: {
            lat: Number,
            lng: Number
        }
    },

    // Session info
    sessionId: String,

    // Result
    result: {
        success: Boolean,
        errorCode: String,
        errorMessage: String
    }
}, {
    timestamps: true
});

// Indexes for efficient querying
auditLogSchema.index({ entity: 1, entityId: 1 });
auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ severity: 1 });
auditLogSchema.index({ 'compliance.requiresReview': 1 });

// Static method to log an action
auditLogSchema.statics.log = async function (data) {
    try {
        return await this.create(data);
    } catch (error) {
        console.error('Audit log error:', error);
        // Don't throw - audit failures shouldn't break operations
    }
};

// Static method to get user activity
auditLogSchema.statics.getUserActivity = async function (userId, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return await this.find({
        actor: userId,
        createdAt: { $gte: startDate }
    }).sort({ createdAt: -1 }).limit(100);
};

// Static method to get entity history
auditLogSchema.statics.getEntityHistory = async function (entity, entityId) {
    return await this.find({
        entity,
        entityId
    }).sort({ createdAt: -1 }).populate('actor', 'name email role');
};

module.exports = mongoose.model('AuditLog', auditLogSchema);
