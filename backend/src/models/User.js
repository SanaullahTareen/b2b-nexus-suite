const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    password: {
        type: String,
        required: true,
    },
    phone: {
        type: String,
        default: '',
    },
    profileImage: {
        type: String,
        default: '',
    },
    role: {
        type: String,
        enum: ['admin', 'vendor', 'customer'],
        default: 'customer',
    },
    businessDetails: {
        companyName: String,
        taxId: String,
        address: String,
        phone: String,
        website: String,
        description: String,
        documents: [String], // Array of URLs to verification documents
    },
    isVerified: {
        type: Boolean,
        default: false, // Vendors need verification
    },
    status: {
        type: String,
        enum: ['active', 'pending', 'blocked'],
        default: 'active',
    },
    walletBalance: {
        type: Number,
        default: 0,
    },
    settings: {
        emailNotifications: { type: Boolean, default: true },
        smsNotifications: { type: Boolean, default: false },
        twoFactorEnabled: { type: Boolean, default: false },
        language: { type: String, default: 'en' },
        timezone: { type: String, default: 'UTC' },
    },
    // Security fields
    emailVerified: {
        type: Boolean,
        default: false,
    },
    emailVerificationToken: {
        type: String,
    },
    emailVerificationExpires: {
        type: Date,
    },
    passwordResetToken: {
        type: String,
    },
    passwordResetExpires: {
        type: Date,
    },
    twoFactorSecret: {
        type: String,
    },
    lastLogin: {
        type: Date,
    },
    loginAttempts: {
        type: Number,
        default: 0,
    },
    lockUntil: {
        type: Date,
    },
    // Additional fields
    addresses: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ShippingAddress',
    }],
    recentlyViewedProducts: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
        },
        viewedAt: {
            type: Date,
            default: Date.now,
        },
    }],
}, {
    timestamps: true,
});

module.exports = mongoose.model('User', userSchema);
