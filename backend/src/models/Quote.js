const mongoose = require('mongoose');

const quoteSchema = new mongoose.Schema({
    quoteNumber: {
        type: String,
        required: true,
        unique: true
    },
    rfq: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'RFQ',
        required: true
    },
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    status: {
        type: String,
        enum: ['draft', 'submitted', 'under_review', 'accepted', 'rejected', 'expired'],
        default: 'draft'
    },
    items: [{
        productName: String,
        specifications: String,
        quantity: Number,
        unit: String,
        unitPrice: Number,
        totalPrice: Number,
        leadTime: Number, // in days
        moq: Number, // Minimum Order Quantity
        warranty: String,
        compliance: [String] // certifications, standards
    }],
    pricing: {
        subtotal: Number,
        taxRate: Number,
        taxAmount: Number,
        shippingCost: Number,
        duties: Number,
        otherCharges: Number,
        totalCost: Number,
        landedCost: Number // Total delivered cost
    },
    paymentTerms: {
        type: String,
        enum: ['Net-15', 'Net-30', 'Net-60', 'Net-90', 'COD', 'advance'],
        default: 'Net-30'
    },
    deliveryTerms: {
        incoterm: { type: String, default: 'FOB' }, // FOB, CIF, DDP, etc.
        estimatedDelivery: Date,
        shippingMethod: String,
        origin: String,
        destination: String
    },
    validity: {
        validFrom: Date,
        validUntil: Date
    },
    expirationDate: {
        type: Date,
        required: true,
    },
    isExpired: {
        type: Boolean,
        default: false,
    },
    attachments: [{
        name: String,
        url: String,
        type: String // spec_sheet, certification, sample_image
    }],
    notes: String,
    complianceDocuments: [{
        name: String,
        url: String,
        type: String // COA, QA, certification
    }],
    counterOffers: [{
        fromUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        proposedPrice: Number,
        proposedTerms: String,
        timestamp: { type: Date, default: Date.now },
        status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
        notes: String,
    }],
    negotiationHistory: [{
        timestamp: Date,
        actor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        action: String,
        notes: String,
        changedFields: mongoose.Schema.Types.Mixed
    }],
    aiSummary: String, // AI-generated summary of quote highlights
    score: {
        overall: Number,
        price: Number,
        leadTime: Number,
        compliance: Number,
        vendorRating: Number
    }
}, {
    timestamps: true
});

// Auto-generate quote number
quoteSchema.pre('save', async function (next) {
    if (!this.quoteNumber) {
        const count = await mongoose.models.Quote.countDocuments();
        this.quoteNumber = `QT-${new Date().getFullYear()}-${String(count + 1).padStart(6, '0')}`;
    }
    next();
});

// Calculate landed cost before saving
quoteSchema.pre('save', function (next) {
    if (this.pricing) {
        this.pricing.landedCost =
            (this.pricing.subtotal || 0) +
            (this.pricing.taxAmount || 0) +
            (this.pricing.shippingCost || 0) +
            (this.pricing.duties || 0) +
            (this.pricing.otherCharges || 0);
    }
    next();
});

module.exports = mongoose.model('Quote', quoteSchema);
