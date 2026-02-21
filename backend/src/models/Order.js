const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    items: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: true,
        },
        name: { type: String, required: true }, // Snapshot of product name
        quantity: { type: Number, required: true },
        priceAtPurchase: { type: Number, required: true },
    }],
    totalAmount: {
        type: Number,
        required: true,
    },
    taxAmount: {
        type: Number,
        default: 0,
    },
    shippingCost: {
        type: Number,
        default: 0,
    },
    discount: {
        type: Number,
        default: 0,
    },
    couponCode: {
        type: String,
    },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'],
        default: 'pending',
    },
    cancellationReason: {
        type: String,
    },
    cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    cancelledAt: {
        type: Date,
    },
    shippingAddress: {
        address: { type: String, required: true },
        city: { type: String, required: true },
        postalCode: { type: String, required: true },
        country: { type: String, required: true },
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'pending',
    },
    shippingDetails: {
        carrier: String,
        trackingNumber: String,
        shippedAt: Date,
        estimatedDelivery: Date,
        shippingMethod: { type: mongoose.Schema.Types.ObjectId, ref: 'ShippingMethod' },
    },
    notes: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        note: String,
        isInternal: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now },
    }],
    timeline: [{
        status: String,
        date: { type: Date, default: Date.now },
        notes: String,
    }],
    isPartialShipment: {
        type: Boolean,
        default: false,
    },
    parentOrderId: {
        type: String, // ID to group split orders together
    },
    // Advanced order management fields
    shipments: [{
        shipmentNumber: String,
        items: [{
            product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
            quantity: Number
        }],
        carrier: String,
        trackingNumber: String,
        shippedAt: Date,
        deliveredAt: Date,
        status: {
            type: String,
            enum: ['pending', 'packed', 'shipped', 'in_transit', 'delivered', 'failed'],
            default: 'pending'
        }
    }],
    backorderItems: [{
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        quantity: Number,
        expectedDate: Date,
        notificationSent: { type: Boolean, default: false }
    }],
    isRecurring: {
        type: Boolean,
        default: false
    },
    recurringSchedule: {
        frequency: {
            type: String,
            enum: ['daily', 'weekly', 'bi-weekly', 'monthly', 'quarterly', 'yearly']
        },
        startDate: Date,
        endDate: Date,
        nextOrderDate: Date,
        isActive: { type: Boolean, default: true },
        lastProcessedDate: Date
    },
    fulfillmentStatus: {
        type: String,
        enum: ['unfulfilled', 'partially_fulfilled', 'fulfilled'],
        default: 'unfulfilled'
    },
    fulfillmentDetails: {
        totalItems: Number,
        fulfilledItems: Number,
        backorderedItems: Number,
        cancelledItems: Number
    },
    scheduledDeliveryDate: Date,
    priority: {
        type: String,
        enum: ['low', 'normal', 'high', 'urgent'],
        default: 'normal'
    },
    tags: [String],
    customFields: mongoose.Schema.Types.Mixed
}, {
    timestamps: true,
});

module.exports = mongoose.model('Order', orderSchema);
