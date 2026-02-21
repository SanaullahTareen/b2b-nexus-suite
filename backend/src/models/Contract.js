const mongoose = require('mongoose');

const contractSchema = new mongoose.Schema({
    contractNumber: {
        type: String,
        required: true,
        unique: true
    },
    title: {
        type: String,
        required: true
    },
    buyer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    relatedRFQ: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'RFQ'
    },
    relatedQuote: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Quote'
    },
    type: {
        type: String,
        enum: ['one_time', 'master_agreement', 'framework', 'blanket_po'],
        default: 'one_time'
    },
    status: {
        type: String,
        enum: ['draft', 'pending_approval', 'active', 'expired', 'terminated', 'renewed'],
        default: 'draft'
    },
    effectiveDate: {
        type: Date,
        required: true
    },
    expirationDate: {
        type: Date,
        required: true
    },
    autoRenewal: {
        enabled: { type: Boolean, default: false },
        noticePeriod: Number // days before expiration
    },
    terms: {
        paymentTerms: String,
        deliveryTerms: String,
        returnPolicy: String,
        warranties: String,
        penaltyClauses: String,
        disputeResolution: String
    },
    clauses: [{
        clauseId: String,
        title: String,
        content: String,
        category: String, // payment, delivery, liability, etc.
        isStandard: Boolean,
        deviations: String // Track changes from standard
    }],
    pricing: {
        type: String,
        enum: ['fixed', 'variable', 'tiered', 'dynamic'],
        default: 'fixed'
    },
    pricingRules: [{
        minQuantity: Number,
        maxQuantity: Number,
        unitPrice: Number,
        discountPercent: Number
    }],
    documents: [{
        name: String,
        url: String,
        type: String, // main_contract, amendment, attachment
        version: { type: Number, default: 1 },
        uploadedAt: Date,
        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }],
    signatures: [{
        party: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        role: String,
        signedAt: Date,
        ipAddress: String,
        method: { type: String, enum: ['e-signature', 'manual', 'digital_certificate'] }
    }],
    versions: [{
        versionNumber: Number,
        changedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        changedAt: Date,
        changes: String,
        documentUrl: String
    }],
    renewalReminders: [{
        reminderDate: Date,
        sentTo: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }],
        sent: { type: Boolean, default: false }
    }],
    compliance: {
        requiredCertifications: [String],
        esgRequirements: [String],
        regulatoryCompliance: [String]
    },
    performanceMetrics: {
        onTimeDelivery: Number,
        qualityScore: Number,
        responsiveness: Number,
        complianceScore: Number
    },
    amendments: [{
        amendmentNumber: String,
        effectiveDate: Date,
        description: String,
        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }],
    terminationNotice: {
        noticePeriod: Number, // days
        terminationReasons: [String]
    },
    metadata: {
        totalValue: Number,
        currency: { type: String, default: 'USD' },
        department: String,
        costCenter: String
    }
}, {
    timestamps: true
});

// Auto-generate contract number
contractSchema.pre('save', async function (next) {
    if (!this.contractNumber) {
        const count = await mongoose.models.Contract.countDocuments();
        this.contractNumber = `CNT-${new Date().getFullYear()}-${String(count + 1).padStart(6, '0')}`;
    }
    next();
});

// Check for renewal reminders
contractSchema.methods.checkRenewalReminders = function () {
    const now = new Date();
    const daysUntilExpiration = Math.ceil((this.expirationDate - now) / (1000 * 60 * 60 * 24));

    // Generate reminders at 90, 60, 30 days before expiration
    const reminderDays = [90, 60, 30];
    return reminderDays.includes(daysUntilExpiration);
};

module.exports = mongoose.model('Contract', contractSchema);
