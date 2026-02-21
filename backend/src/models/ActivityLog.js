const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    action: {
        type: String,
        required: true,
    },
    actionType: {
        type: String,
        enum: ['create', 'update', 'delete', 'login', 'logout', 'view', 'download', 'upload', 'other'],
        required: true,
    },
    resource: {
        type: String, // e.g., 'Order', 'Product', 'User'
    },
    resourceId: {
        type: mongoose.Schema.Types.ObjectId,
    },
    details: {
        type: mongoose.Schema.Types.Mixed,
    },
    ipAddress: {
        type: String,
    },
    userAgent: {
        type: String,
    },
    status: {
        type: String,
        enum: ['success', 'failed'],
        default: 'success',
    },
}, {
    timestamps: true,
});

// Index for faster queries
activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ resource: 1, resourceId: 1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
