const mongoose = require('mongoose');

const anomalySchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['price_spike', 'fraud', 'delivery_risk', 'volume_anomaly', 'payment_pattern', 'supplier_behavior'],
        required: true
    },
    severity: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
        default: 'medium'
    },
    status: {
        type: String,
        enum: ['detected', 'investigating', 'confirmed', 'false_positive', 'resolved'],
        default: 'detected'
    },
    entityType: {
        type: String,
        enum: ['order', 'product', 'supplier', 'customer', 'invoice', 'payment'],
        required: true
    },
    entityId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        refPath: 'entityType'
    },
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    detectedValue: mongoose.Schema.Types.Mixed,
    expectedValue: mongoose.Schema.Types.Mixed,
    deviation: {
        type: Number, // percentage or absolute deviation
    },
    confidence: {
        type: Number,
        min: 0,
        max: 1,
        default: 0.8 // ML model confidence score
    },
    mlModel: {
        name: String,
        version: String,
        features: [String]
    },
    impact: {
        financial: Number,
        operational: String,
        reputational: String
    },
    indicators: [{
        key: String,
        value: mongoose.Schema.Types.Mixed,
        threshold: mongoose.Schema.Types.Mixed,
        breached: Boolean
    }],
    rootCause: {
        type: String
    },
    recommendations: [{
        action: String,
        priority: String,
        estimatedImpact: String
    }],
    investigation: {
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        startedAt: Date,
        notes: [{
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            note: String,
            timestamp: {
                type: Date,
                default: Date.now
            }
        }],
        resolution: String,
        resolvedAt: Date
    },
    notifications: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        channel: {
            type: String,
            enum: ['email', 'sms', 'push', 'in_app']
        },
        sentAt: Date,
        acknowledged: Boolean,
        acknowledgedAt: Date
    }],
    relatedAnomalies: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Anomaly'
    }],
    metadata: mongoose.Schema.Types.Mixed
}, {
    timestamps: true
});

// Indexes for efficient querying
anomalySchema.index({ type: 1, status: 1, createdAt: -1 });
anomalySchema.index({ entityType: 1, entityId: 1 });
anomalySchema.index({ severity: 1, status: 1 });
anomalySchema.index({ 'investigation.assignedTo': 1 });

// Detection History Schema
const detectionHistorySchema = new mongoose.Schema({
    anomalyType: {
        type: String,
        required: true
    },
    entityType: String,
    entityId: mongoose.Schema.Types.ObjectId,
    detectionTime: {
        type: Date,
        default: Date.now
    },
    features: mongoose.Schema.Types.Mixed,
    score: Number,
    threshold: Number,
    triggered: Boolean
}, {
    timestamps: true
});

detectionHistorySchema.index({ anomalyType: 1, detectionTime: -1 });

// ML Model Configuration Schema
const mlModelConfigSchema = new mongoose.Schema({
    modelName: {
        type: String,
        required: true,
        unique: true
    },
    modelType: {
        type: String,
        enum: ['price_prediction', 'fraud_detection', 'risk_assessment', 'pattern_recognition'],
        required: true
    },
    version: {
        type: String,
        required: true
    },
    active: {
        type: Boolean,
        default: true
    },
    parameters: {
        algorithm: String,
        features: [String],
        thresholds: mongoose.Schema.Types.Mixed,
        trainingData: {
            startDate: Date,
            endDate: Date,
            recordCount: Number
        }
    },
    performance: {
        accuracy: Number,
        precision: Number,
        recall: Number,
        f1Score: Number,
        lastEvaluated: Date
    },
    deployedAt: Date,
    deployedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

const Anomaly = mongoose.model('Anomaly', anomalySchema);
const DetectionHistory = mongoose.model('DetectionHistory', detectionHistorySchema);
const MLModelConfig = mongoose.model('MLModelConfig', mlModelConfigSchema);

module.exports = { Anomaly, DetectionHistory, MLModelConfig };
