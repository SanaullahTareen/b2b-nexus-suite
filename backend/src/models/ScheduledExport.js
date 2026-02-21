const mongoose = require('mongoose');

const scheduledExportSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    exportType: {
        type: String,
        enum: ['products', 'orders', 'customers', 'analytics'],
        required: true
    },
    frequency: {
        type: String,
        enum: ['daily', 'weekly', 'monthly'],
        required: true
    },
    format: {
        type: String,
        enum: ['csv', 'excel', 'xlsx'],
        default: 'csv'
    },
    email: {
        type: String,
        required: true
    },
    filters: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    isActive: {
        type: Boolean,
        default: true
    },
    lastRun: Date,
    nextRun: {
        type: Date,
        required: true
    },
    runCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('ScheduledExport', scheduledExportSchema);
