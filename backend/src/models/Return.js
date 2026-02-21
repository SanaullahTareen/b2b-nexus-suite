const mongoose = require('mongoose');

const returnSchema = new mongoose.Schema({
    returnNumber: {
        type: String,
        unique: true,
        required: true
    },
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true
    },
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    items: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product'
        },
        quantity: Number,
        reason: {
            type: String,
            enum: ['defective', 'wrong_item', 'damaged', 'not_as_described', 'changed_mind', 'other'],
            required: true
        },
        reasonDetails: String,
        images: [String],
        refundAmount: Number
    }],
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'received', 'inspecting', 'completed', 'cancelled'],
        default: 'pending'
    },
    refundMethod: {
        type: String,
        enum: ['original_payment', 'store_credit', 'bank_transfer'],
        default: 'original_payment'
    },
    totalRefundAmount: Number,
    shippingLabel: {
        trackingNumber: String,
        carrier: String,
        labelUrl: String,
        cost: Number
    },
    returnAddress: {
        street: String,
        city: String,
        state: String,
        country: String,
        postalCode: String
    },
    inspection: {
        inspectedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        inspectionDate: Date,
        notes: String,
        approved: Boolean
    },
    refundProcessed: {
        type: Boolean,
        default: false
    },
    refundDate: Date,
    creditNote: {
        noteNumber: String,
        amount: Number,
        issueDate: Date
    },
    timeline: [{
        status: String,
        timestamp: Date,
        note: String,
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }]
}, {
    timestamps: true
});

returnSchema.pre('save', async function (next) {
    if (this.isNew && !this.returnNumber) {
        const count = await this.constructor.countDocuments();
        this.returnNumber = `RMA-${Date.now()}-${count + 1}`;
    }
    next();
});

module.exports = mongoose.model('Return', returnSchema);
