const mongoose = require('mongoose');

const featureFlagSchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    description: String,
    enabled: {
        type: Boolean,
        default: false
    },
    // Targeting rules
    targeting: {
        // Enable for specific users
        users: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }],
        // Enable for specific roles
        roles: [{
            type: String,
            enum: ['admin', 'vendor', 'customer']
        }],
        // Percentage rollout
        percentage: {
            type: Number,
            min: 0,
            max: 100
        },
        // Custom rules
        customRules: [{
            field: String,
            operator: {
                type: String,
                enum: ['equals', 'not_equals', 'contains', 'not_contains', 'gt', 'lt']
            },
            value: String
        }]
    },
    // Environment
    environments: {
        development: Boolean,
        staging: Boolean,
        production: Boolean
    },
    // Metadata
    tags: [String],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    lastModifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

const systemPolicySchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    description: String,
    category: {
        type: String,
        enum: ['pricing', 'shipping', 'returns', 'payments', 'compliance', 'security', 'operations'],
        required: true
    },
    value: {
        type: mongoose.Schema.Mixed,
        required: true
    },
    valueType: {
        type: String,
        enum: ['string', 'number', 'boolean', 'json', 'array'],
        required: true
    },
    // Validation
    validation: {
        min: Number,
        max: Number,
        regex: String,
        enum: [String]
    },
    // Change tracking
    version: {
        type: Number,
        default: 1
    },
    previousVersions: [{
        value: mongoose.Schema.Mixed,
        changedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        changedAt: Date,
        reason: String
    }],
    // Effective date
    effectiveFrom: Date,
    effectiveUntil: Date,

    lastModifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    requiresApproval: {
        type: Boolean,
        default: false
    },
    approved: {
        type: Boolean,
        default: false
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    approvalDate: Date
}, {
    timestamps: true
});

// Track version changes
systemPolicySchema.pre('save', function (next) {
    if (this.isModified('value') && !this.isNew) {
        this.previousVersions.push({
            value: this.value,
            changedBy: this.lastModifiedBy,
            changedAt: new Date()
        });
        this.version += 1;
    }
    next();
});

const maintenanceModeSchema = new mongoose.Schema({
    enabled: {
        type: Boolean,
        default: false
    },
    message: {
        type: String,
        default: 'System is under maintenance. Please check back later.'
    },
    estimatedDowntime: String,
    allowedIPs: [String],
    allowedRoles: [{
        type: String,
        enum: ['admin', 'vendor', 'customer']
    }],
    scheduledStart: Date,
    scheduledEnd: Date,
    enabledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    enabledAt: Date,
    disabledAt: Date
}, {
    timestamps: true
});

const systemHealthSchema = new mongoose.Schema({
    timestamp: {
        type: Date,
        default: Date.now,
        index: true
    },
    status: {
        type: String,
        enum: ['healthy', 'degraded', 'down'],
        default: 'healthy'
    },
    components: {
        database: {
            status: String,
            latency: Number,
            connections: Number
        },
        api: {
            status: String,
            latency: Number,
            requestsPerMinute: Number
        },
        storage: {
            status: String,
            usagePercent: Number,
            availableGB: Number
        },
        cache: {
            status: String,
            hitRate: Number
        },
        queue: {
            status: String,
            pendingJobs: Number
        }
    },
    metrics: {
        cpu: Number,
        memory: Number,
        disk: Number,
        activeUsers: Number,
        errorRate: Number
    },
    incidents: [{
        component: String,
        severity: {
            type: String,
            enum: ['low', 'medium', 'high', 'critical']
        },
        message: String,
        timestamp: Date
    }]
});

// Auto-expire old health records after 30 days
systemHealthSchema.index({ timestamp: 1 }, { expireAfterSeconds: 2592000 });

const FeatureFlag = mongoose.model('FeatureFlag', featureFlagSchema);
const SystemPolicy = mongoose.model('SystemPolicy', systemPolicySchema);
const MaintenanceMode = mongoose.model('MaintenanceMode', maintenanceModeSchema);
const SystemHealth = mongoose.model('SystemHealth', systemHealthSchema);

module.exports = {
    FeatureFlag,
    SystemPolicy,
    MaintenanceMode,
    SystemHealth
};
