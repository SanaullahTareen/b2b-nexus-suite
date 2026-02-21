const mongoose = require('mongoose');

const paymentMethodSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    type: {
        type: String,
        enum: ['card', 'bank_account', 'wire_transfer', 'net_terms', 'escrow'],
        required: true
    },
    isDefault: {
        type: Boolean,
        default: false
    },
    // Card details
    card: {
        brand: String,
        last4: String,
        expiryMonth: Number,
        expiryYear: Number,
        holderName: String,
        billingAddress: {
            street: String,
            city: String,
            state: String,
            country: String,
            postalCode: String
        }
    },
    // Bank account (ACH)
    bankAccount: {
        accountType: {
            type: String,
            enum: ['checking', 'savings']
        },
        routingNumber: String,
        accountNumberLast4: String,
        bankName: String,
        accountHolderName: String
    },
    // Wire transfer
    wireTransfer: {
        bankName: String,
        swiftCode: String,
        iban: String,
        accountNumber: String,
        beneficiaryName: String,
        beneficiaryAddress: String
    },
    // Net terms
    netTerms: {
        creditLimit: Number,
        paymentTerms: Number, // days
        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        approvalDate: Date,
        currentBalance: {
            type: Number,
            default: 0
        }
    },
    // Escrow
    escrow: {
        provider: String,
        accountId: String,
        releaseConditions: String
    },
    // Payment gateway tokens
    stripeToken: String,
    paypalToken: String,
    status: {
        type: String,
        enum: ['active', 'expired', 'suspended', 'pending_verification'],
        default: 'active'
    },
    verified: {
        type: Boolean,
        default: false
    },
    verificationDate: Date
}, {
    timestamps: true
});

// Ensure only one default per user
paymentMethodSchema.pre('save', async function (next) {
    if (this.isDefault) {
        await this.constructor.updateMany(
            { user: this.user, _id: { $ne: this._id } },
            { isDefault: false }
        );
    }
    next();
});

module.exports = mongoose.model('PaymentMethod', paymentMethodSchema);
