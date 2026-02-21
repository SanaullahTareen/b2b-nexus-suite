const mongoose = require('mongoose');

const vendorRatingSchema = new mongoose.Schema({
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true,
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    aspects: {
        productQuality: { type: Number, min: 1, max: 5 },
        communication: { type: Number, min: 1, max: 5 },
        shipping: { type: Number, min: 1, max: 5 },
        packaging: { type: Number, min: 1, max: 5 },
    },
    comment: {
        type: String,
    },
    response: {
        message: String,
        date: Date,
    },
}, {
    timestamps: true,
});

const vendorPerformanceSchema = new mongoose.Schema({
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true,
    },
    totalOrders: {
        type: Number,
        default: 0,
    },
    completedOrders: {
        type: Number,
        default: 0,
    },
    cancelledOrders: {
        type: Number,
        default: 0,
    },
    totalRevenue: {
        type: Number,
        default: 0,
    },
    averageRating: {
        type: Number,
        default: 0,
    },
    totalRatings: {
        type: Number,
        default: 0,
    },
    responseTime: {
        type: Number, // in hours
        default: 0,
    },
    onTimeDeliveryRate: {
        type: Number, // percentage
        default: 100,
    },
    returnRate: {
        type: Number, // percentage
        default: 0,
    },
    lastUpdated: {
        type: Date,
        default: Date.now,
    },
}, {
    timestamps: true,
});

const vendorCommissionSchema = new mongoose.Schema({
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    commissionRate: {
        type: Number,
        required: true,
        default: 10, // 10% commission
    },
    flatFee: {
        type: Number,
        default: 0,
    },
    period: {
        type: String,
        enum: ['per_order', 'monthly', 'annual'],
        default: 'per_order',
    },
    isActive: {
        type: Boolean,
        default: true,
    },
}, {
    timestamps: true,
});

const vendorPayoutSchema = new mongoose.Schema({
    payoutNumber: {
        type: String,
        required: true,
        unique: true,
    },
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    amount: {
        type: Number,
        required: true,
    },
    commission: {
        type: Number,
        required: true,
    },
    netAmount: {
        type: Number,
        required: true,
    },
    currency: {
        type: String,
        default: 'USD',
    },
    orders: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
    }],
    status: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'failed'],
        default: 'pending',
    },
    paymentMethod: {
        type: String,
        enum: ['bank_transfer', 'paypal', 'stripe'],
    },
    transactionId: {
        type: String,
    },
    processedAt: {
        type: Date,
    },
}, {
    timestamps: true,
});

// Auto-generate payout number
vendorPayoutSchema.pre('save', async function (next) {
    if (this.isNew) {
        const count = await mongoose.model('VendorPayout').countDocuments();
        this.payoutNumber = `PAY-${new Date().getFullYear()}-${String(count + 1).padStart(6, '0')}`;
    }
    next();
});

const VendorRating = mongoose.model('VendorRating', vendorRatingSchema);
const VendorPerformance = mongoose.model('VendorPerformance', vendorPerformanceSchema);
const VendorCommission = mongoose.model('VendorCommission', vendorCommissionSchema);
const VendorPayout = mongoose.model('VendorPayout', vendorPayoutSchema);

module.exports = { VendorRating, VendorPerformance, VendorCommission, VendorPayout };
