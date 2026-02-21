const mongoose = require('mongoose');

const creditLimitSchema = new mongoose.Schema({
    buyer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true,
    },
    totalLimit: {
        type: Number,
        required: true,
        default: 10000,
    },
    usedCredit: {
        type: Number,
        default: 0,
    },
    availableCredit: {
        type: Number,
        default: 10000,
    },
    currency: {
        type: String,
        default: 'USD',
    },
    status: {
        type: String,
        enum: ['active', 'suspended', 'exceeded'],
        default: 'active',
    },
    creditHistory: [{
        amount: Number,
        type: { type: String, enum: ['used', 'released', 'adjusted'] },
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
        date: { type: Date, default: Date.now },
        notes: String,
    }],
    lastReviewed: {
        type: Date,
        default: Date.now,
    },
}, {
    timestamps: true,
});

module.exports = mongoose.model('CreditLimit', creditLimitSchema);
