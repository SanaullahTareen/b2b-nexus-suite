const mongoose = require('mongoose');

const shippingMethodSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    carrier: {
        type: String,
        enum: ['fedex', 'ups', 'dhl', 'usps', 'local', 'custom'],
        required: true,
    },
    description: {
        type: String,
    },
    baseCost: {
        type: Number,
        required: true,
    },
    perKgCost: {
        type: Number,
        default: 0,
    },
    estimatedDays: {
        min: Number,
        max: Number,
    },
    availableCountries: [String],
    isActive: {
        type: Boolean,
        default: true,
    },
    trackingAvailable: {
        type: Boolean,
        default: true,
    },
}, {
    timestamps: true,
});

const shippingAddressSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    label: {
        type: String, // e.g., "Office", "Warehouse"
    },
    fullName: {
        type: String,
        required: true,
    },
    phone: {
        type: String,
        required: true,
    },
    addressLine1: {
        type: String,
        required: true,
    },
    addressLine2: {
        type: String,
    },
    city: {
        type: String,
        required: true,
    },
    state: {
        type: String,
        required: true,
    },
    postalCode: {
        type: String,
        required: true,
    },
    country: {
        type: String,
        required: true,
    },
    isDefault: {
        type: Boolean,
        default: false,
    },
}, {
    timestamps: true,
});

const ShippingMethod = mongoose.model('ShippingMethod', shippingMethodSchema);
const ShippingAddress = mongoose.model('ShippingAddress', shippingAddressSchema);

module.exports = { ShippingMethod, ShippingAddress };
