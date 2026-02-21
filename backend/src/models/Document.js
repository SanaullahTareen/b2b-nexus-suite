const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
    documentNumber: {
        type: String,
        required: true,
        unique: true,
    },
    type: {
        type: String,
        enum: ['purchase_order', 'proforma_invoice', 'tax_invoice', 'delivery_challan', 'contract', 'certificate', 'other'],
        required: true,
    },
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
    },
    relatedOrder: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
    },
    relatedInvoice: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Invoice',
    },
    uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    sharedWith: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    }],
    fileUrl: {
        type: String,
        required: true,
    },
    fileName: {
        type: String,
        required: true,
    },
    fileSize: {
        type: Number,
    },
    mimeType: {
        type: String,
    },
    status: {
        type: String,
        enum: ['draft', 'active', 'archived'],
        default: 'active',
    },
    signature: {
        signedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
        signedAt: Date,
        signatureUrl: String,
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
    },
}, {
    timestamps: true,
});

// Auto-generate document number
documentSchema.pre('save', async function(next) {
    if (this.isNew) {
        const count = await mongoose.model('Document').countDocuments();
        const prefix = this.type.toUpperCase().substring(0, 3);
        this.documentNumber = `${prefix}-${new Date().getFullYear()}-${String(count + 1).padStart(6, '0')}`;
    }
    next();
});

module.exports = mongoose.model('Document', documentSchema);
