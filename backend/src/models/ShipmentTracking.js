const mongoose = require('mongoose');

const shipmentTrackingSchema = new mongoose.Schema({
    trackingNumber: {
        type: String,
        required: true,
        unique: true
    },
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true
    },
    carrier: {
        name: String,
        trackingUrl: String,
        contactInfo: String
    },
    status: {
        type: String,
        enum: ['pending', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'failed', 'returned'],
        default: 'pending'
    },

    // Supply chain milestones
    milestones: [{
        stage: {
            type: String,
            enum: ['po_issued', 'materials_procured', 'production_started', 'production_completed',
                'qc_inspection', 'qc_passed', 'packaging', 'ready_for_dispatch', 'dispatched',
                'in_transit', 'customs_clearance', 'out_for_delivery', 'delivered'],
            required: true
        },
        timestamp: {
            type: Date,
            default: Date.now
        },
        location: String,
        notes: String,
        completedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        documents: [{
            name: String,
            url: String,
            type: String
        }]
    }],

    // Current location tracking
    location: {
        current: {
            latitude: Number,
            longitude: Number,
            address: String,
            city: String,
            country: String
        },
        origin: {
            latitude: Number,
            longitude: Number,
            address: String,
            city: String,
            country: String
        },
        destination: {
            latitude: Number,
            longitude: Number,
            address: String,
            city: String,
            country: String
        }
    },

    // Shipment details
    shipmentDetails: {
        method: { type: String, enum: ['air', 'sea', 'road', 'rail', 'express'] },
        mode: String, // FCL, LCL, Courier, etc.
        containerNumber: String,
        sealNumber: String,
        weight: Number,
        weightUnit: { type: String, default: 'kg' },
        volume: Number,
        volumeUnit: { type: String, default: 'm3' },
        packages: Number,
        estimatedDeliveryDate: Date,
        actualDeliveryDate: Date
    },

    // Production tracking
    production: {
        status: {
            type: String,
            enum: ['not_started', 'in_progress', 'completed', 'on_hold'],
            default: 'not_started'
        },
        startDate: Date,
        completionDate: Date,
        estimatedCompletionDate: Date,
        progressPercent: { type: Number, default: 0 },
        batchNumber: String,
        productionLine: String,
        qcStatus: {
            type: String,
            enum: ['pending', 'in_progress', 'passed', 'failed', 'conditional'],
            default: 'pending'
        }
    },

    // Quality control and compliance
    qualityControl: {
        inspectionDate: Date,
        inspector: String,
        status: {
            type: String,
            enum: ['pending', 'passed', 'failed', 'conditional']
        },
        defectRate: Number,
        samplesChecked: Number,
        failedSamples: Number,
        report: String, // URL to QC report
        certificates: [{
            name: String,
            type: String, // COA, QA, ISO, etc.
            url: String,
            issueDate: Date,
            expiryDate: Date
        }]
    },

    // Batch traceability
    batchInfo: {
        batchNumber: String,
        lotNumber: String,
        manufacturingDate: Date,
        expiryDate: Date,
        rawMaterials: [{
            name: String,
            batchNumber: String,
            supplier: String,
            quantity: Number
        }],
        productionRecords: String, // URL to detailed records
        complianceDocuments: [{
            name: String,
            url: String,
            type: String
        }]
    },

    // Customs and compliance
    customs: {
        status: {
            type: String,
            enum: ['not_required', 'pending', 'in_clearance', 'cleared', 'held', 'rejected']
        },
        clearanceDate: Date,
        customsOffice: String,
        declarationNumber: String,
        dutyPaid: Number,
        documents: [{
            name: String,
            url: String,
            type: String
        }]
    },

    // Cost tracking
    costs: {
        shippingCost: Number,
        insuranceCost: Number,
        customsDuty: Number,
        taxes: Number,
        handlingFees: Number,
        otherCharges: Number,
        totalCost: Number,
        currency: { type: String, default: 'USD' }
    },

    // Environmental impact
    environmental: {
        carbonFootprint: Number, // kg CO2
        transportMode: String,
        distance: Number, // km
        fuelType: String,
        recyclablePackaging: Boolean,
        sustainabilityScore: Number
    },

    // Notifications
    notifications: [{
        type: {
            type: String,
            enum: ['milestone_reached', 'delay', 'issue', 'delivered']
        },
        message: String,
        timestamp: Date,
        sentTo: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }]
    }],

    // Delays and issues
    issues: [{
        type: {
            type: String,
            enum: ['delay', 'damage', 'missing_items', 'documentation', 'quality', 'other']
        },
        description: String,
        reportedAt: Date,
        reportedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        status: {
            type: String,
            enum: ['open', 'in_progress', 'resolved', 'closed'],
            default: 'open'
        },
        resolution: String,
        resolvedAt: Date
    }],

    // Real-time updates
    updates: [{
        timestamp: Date,
        status: String,
        location: String,
        description: String,
        source: String // carrier, manual, system
    }],

    metadata: {
        lastUpdated: Date,
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        isVisible: {
            customer: { type: Boolean, default: true },
            vendor: { type: Boolean, default: true }
        }
    }
}, {
    timestamps: true
});

// Auto-generate tracking number
shipmentTrackingSchema.pre('save', async function (next) {
    if (!this.trackingNumber) {
        const count = await mongoose.models.ShipmentTracking.countDocuments();
        this.trackingNumber = `TRK-${new Date().getFullYear()}-${String(count + 1).padStart(8, '0')}`;
    }
    next();
});

// Calculate carbon footprint
shipmentTrackingSchema.methods.calculateCarbonFootprint = function () {
    const emissionFactors = {
        air: 0.82, // kg CO2 per km
        sea: 0.01,
        road: 0.19,
        rail: 0.04,
        express: 1.5
    };

    const method = this.shipmentDetails?.method || 'road';
    const distance = this.environmental?.distance || 0;
    const factor = emissionFactors[method] || 0.2;

    this.environmental = this.environmental || {};
    this.environmental.carbonFootprint = distance * factor;
};

// Get current milestone
shipmentTrackingSchema.methods.getCurrentMilestone = function () {
    if (!this.milestones || this.milestones.length === 0) return null;
    return this.milestones[this.milestones.length - 1];
};

module.exports = mongoose.model('ShipmentTracking', shipmentTrackingSchema);
