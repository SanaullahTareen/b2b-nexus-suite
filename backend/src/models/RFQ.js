const mongoose = require('mongoose');

const rfqSchema = new mongoose.Schema({
    rfqNumber: {
        type: String,
        required: true,
        unique: true
    },
    buyer: {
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
    items: [{
        productName: String,
        specifications: String,
        quantity: Number,
        unit: String,
        targetPrice: Number,
        attachments: [String]
    }],
    targetDeliveryDate: Date,
    shippingAddress: {
        street: String,
        city: String,
        state: String,
        country: String,
        zipCode: String
    },
    status: {
        type: String,
        enum: ['draft', 'published', 'in_review', 'quotes_received', 'closed', 'cancelled'],
        default: 'draft'
    },
    invitedVendors: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    quotes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Quote'
    }],
    selectedQuote: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Quote'
    },
    attachments: [String],
    paymentTerms: {
        type: String,
        enum: ['Net-15', 'Net-30', 'Net-60', 'Net-90', 'COD', 'advance'],
        default: 'Net-30'
    },
    closingDate: Date,
    expirationDate: {
        type: Date,
    },
    isExpired: {
        type: Boolean,
        default: false,
    },
    notes: String,
    stakeholders: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        role: {
            type: String,
            enum: ['creator', 'approver', 'reviewer', 'viewer']
        },
        permissions: [String]
    }],
    history: [{
        action: String,
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        timestamp: { type: Date, default: Date.now },
        details: mongoose.Schema.Types.Mixed,
    }],
    metadata: {
        totalBudget: Number,
        currency: { type: String, default: 'USD' },
        priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' }
    }
}, {
    timestamps: true
});

// Auto-generate RFQ number
rfqSchema.pre('save', async function (next) {
    if (!this.rfqNumber) {
        const count = await mongoose.models.RFQ.countDocuments();
        this.rfqNumber = `RFQ-${new Date().getFullYear()}-${String(count + 1).padStart(6, '0')}`;
    }
    next();
});

module.exports = mongoose.model('RFQ', rfqSchema);
