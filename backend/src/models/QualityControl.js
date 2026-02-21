const mongoose = require('mongoose');

const qcChecklistTemplateSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    category: {
        type: String,
        enum: ['receiving', 'in_process', 'final', 'packaging', 'shipping'],
        required: true
    },
    applicableProductTypes: [String],
    checkpoints: [{
        id: String,
        label: String,
        description: String,
        type: {
            type: String,
            enum: ['pass_fail', 'measurement', 'visual', 'sample', 'document'],
            required: true
        },
        required: {
            type: Boolean,
            default: true
        },
        specification: {
            min: Number,
            max: Number,
            unit: String,
            tolerance: Number,
            reference: String
        },
        photoRequired: Boolean,
        videoRequired: Boolean,
        order: Number
    }],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    active: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

const qcInspectionSchema = new mongoose.Schema({
    inspectionNumber: {
        type: String,
        unique: true,
        required: true
    },
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true
    },
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    template: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'QCChecklistTemplate'
    },
    batchNumber: String,
    lotNumber: String,
    quantity: {
        type: Number,
        required: true
    },
    sampleSize: Number,
    status: {
        type: String,
        enum: ['pending', 'in_progress', 'passed', 'failed', 'conditional', 'retest'],
        default: 'pending'
    },
    priority: {
        type: String,
        enum: ['low', 'normal', 'high', 'urgent'],
        default: 'normal'
    },
    inspector: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    startTime: Date,
    endTime: Date,
    location: {
        facility: String,
        station: String,
        area: String
    },
    checkpoints: [{
        checkpointId: String,
        label: String,
        type: String,
        status: {
            type: String,
            enum: ['pass', 'fail', 'na', 'pending']
        },
        value: mongoose.Schema.Types.Mixed,
        specification: mongoose.Schema.Types.Mixed,
        withinSpec: Boolean,
        deviation: Number,
        notes: String,
        evidence: [{
            type: {
                type: String,
                enum: ['photo', 'video', 'document', 'measurement']
            },
            url: String,
            filename: String,
            uploadedAt: Date,
            metadata: mongoose.Schema.Types.Mixed
        }],
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    overallResult: {
        type: String,
        enum: ['pass', 'fail', 'conditional'],
    },
    defectsFound: [{
        type: {
            type: String,
            enum: ['critical', 'major', 'minor', 'cosmetic']
        },
        category: String,
        description: String,
        quantity: Number,
        location: String,
        photos: [String],
        actionRequired: String
    }],
    measurements: [{
        parameter: String,
        value: Number,
        unit: String,
        specification: {
            min: Number,
            max: Number,
            target: Number
        },
        conformity: Boolean
    }],
    environmentalConditions: {
        temperature: Number,
        humidity: Number,
        pressure: Number,
        recordedAt: Date
    },
    comments: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        text: String,
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    correctiveActions: [{
        issue: String,
        action: String,
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        dueDate: Date,
        status: {
            type: String,
            enum: ['open', 'in_progress', 'completed', 'verified'],
            default: 'open'
        },
        completedAt: Date
    }],
    approvals: [{
        role: String,
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected']
        },
        comments: String,
        timestamp: Date
    }],
    certificate: {
        issued: Boolean,
        certificateNumber: String,
        issuedAt: Date,
        validUntil: Date,
        documentUrl: String
    },
    metadata: mongoose.Schema.Types.Mixed
}, {
    timestamps: true
});

// Indexes
qcInspectionSchema.index({ order: 1, product: 1 });
qcInspectionSchema.index({ status: 1, priority: 1 });
qcInspectionSchema.index({ inspector: 1, createdAt: -1 });
qcInspectionSchema.index({ overallResult: 1 });

// Defect Trend Schema
const defectTrendSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    supplier: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    period: {
        start: Date,
        end: Date
    },
    defectType: String,
    defectCategory: String,
    totalInspections: Number,
    defectsFound: Number,
    defectRate: Number, // percentage
    trend: {
        type: String,
        enum: ['improving', 'stable', 'degrading']
    },
    severity: {
        critical: Number,
        major: Number,
        minor: Number,
        cosmetic: Number
    },
    topDefects: [{
        description: String,
        count: Number,
        percentage: Number
    }],
    affectedBatches: [String],
    financialImpact: Number,
    recommendations: [String]
}, {
    timestamps: true
});

defectTrendSchema.index({ product: 1, 'period.start': -1 });
defectTrendSchema.index({ supplier: 1, 'period.start': -1 });

// QC Performance Metrics Schema
const qcPerformanceSchema = new mongoose.Schema({
    period: {
        start: Date,
        end: Date
    },
    inspector: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    totalInspections: Number,
    avgInspectionTime: Number, // minutes
    passRate: Number,
    failRate: Number,
    accuracyScore: Number, // based on re-inspections
    productivityScore: Number,
    defectsDetected: {
        critical: Number,
        major: Number,
        minor: Number,
        cosmetic: Number
    },
    certificationStatus: {
        type: String,
        enum: ['certified', 'provisional', 'training', 'expired']
    },
    trainingRequired: [String],
    performanceRating: {
        type: Number,
        min: 0,
        max: 5
    }
}, {
    timestamps: true
});

qcPerformanceSchema.index({ inspector: 1, 'period.start': -1 });

const QCChecklistTemplate = mongoose.model('QCChecklistTemplate', qcChecklistTemplateSchema);
const QCInspection = mongoose.model('QCInspection', qcInspectionSchema);
const DefectTrend = mongoose.model('DefectTrend', defectTrendSchema);
const QCPerformance = mongoose.model('QCPerformance', qcPerformanceSchema);

module.exports = { QCChecklistTemplate, QCInspection, DefectTrend, QCPerformance };
