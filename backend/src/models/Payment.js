const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    amount: {
        type: Number,
        required: true,
    },
    currency: {
        type: String,
        default: 'USD',
        enum: ['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'JPY', 'CNY'],
    },
    paymentMethod: {
        type: String,
        required: true,
        enum: ['stripe', 'paypal', 'razorpay', 'bank_transfer', 'cod', 'wallet'],
    },
    paymentTerms: {
        type: String,
        enum: ['immediate', 'net_30', 'net_60', 'net_90', 'cod'],
        default: 'immediate',
    },
    taxAmount: {
        type: Number,
        default: 0,
    },
    taxRate: {
        type: Number,
        default: 0,
    },
    taxType: {
        type: String,
        enum: ['GST', 'VAT', 'SALES_TAX', 'NONE'],
        default: 'NONE',
    },
    status: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'failed', 'refunded', 'cancelled'],
        default: 'pending',
    },
    transactionId: {
        type: String,
    },
    gatewayResponse: {
        type: mongoose.Schema.Types.Mixed,
    },
    paymentDate: {
        type: Date,
    },
    dueDate: {
        type: Date,
    },
    notes: {
        type: String,
    },
}, {
    timestamps: true,
});

module.exports = mongoose.model('Payment', paymentSchema);
