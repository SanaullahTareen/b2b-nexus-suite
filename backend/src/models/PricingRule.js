const mongoose = require('mongoose');

const pricingRuleSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product'
    },
    category: String, // If rule applies to entire category
    ruleType: {
        type: String,
        enum: ['tiered', 'loyalty', 'seasonal', 'contract_based', 'promotional', 'dynamic'],
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    priority: {
        type: Number,
        default: 0 // Higher priority rules apply first
    },

    // Tiered pricing
    tiers: [{
        minQuantity: Number,
        maxQuantity: Number,
        price: Number,
        discountPercent: Number
    }],

    // Loyalty-based pricing
    loyaltyRules: {
        enabled: Boolean,
        tiers: [{
            level: String, // bronze, silver, gold, platinum
            minOrderValue: Number,
            minOrderCount: Number,
            discountPercent: Number
        }]
    },

    // Seasonal pricing
    seasonalRules: {
        enabled: Boolean,
        seasons: [{
            name: String,
            startDate: Date,
            endDate: Date,
            priceMultiplier: Number, // 0.9 = 10% discount, 1.1 = 10% markup
            discountPercent: Number
        }]
    },

    // Contract-based pricing
    contractRules: {
        contract: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Contract'
        },
        fixedPrice: Number,
        discountPercent: Number,
        validUntil: Date
    },

    // Dynamic pricing based on behavior
    dynamicRules: {
        enabled: Boolean,
        factors: {
            demandElasticity: Number, // Adjust price based on demand
            competitorPricing: Boolean,
            inventoryLevel: Boolean, // Reduce price for overstock
            customerSegment: String,
            timeOfDay: Boolean // Peak/off-peak pricing
        },
        priceFloor: Number, // Minimum allowed price
        priceCeiling: Number, // Maximum allowed price
        adjustmentInterval: Number // Minutes between price updates
    },

    // Margin guardrails
    marginControls: {
        enabled: Boolean,
        minMarginPercent: Number,
        targetMarginPercent: Number,
        maxDiscountPercent: Number,
        requiresApproval: {
            enabled: Boolean,
            threshold: Number // Discount % that triggers approval
        }
    },

    // Customer-specific pricing
    customerRules: [{
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        customPrice: Number,
        discountPercent: Number,
        validFrom: Date,
        validUntil: Date
    }],

    // Promotional pricing
    promotionalRules: {
        enabled: Boolean,
        promoCode: String,
        discountType: { type: String, enum: ['percent', 'fixed'] },
        discountValue: Number,
        startDate: Date,
        endDate: Date,
        usageLimit: Number,
        usedCount: { type: Number, default: 0 },
        applicableProducts: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product'
        }]
    },

    // Volume discount thresholds
    volumeDiscounts: [{
        minValue: Number, // Minimum order value
        discountPercent: Number
    }],

    // Approval workflow
    approvalWorkflow: {
        required: Boolean,
        approvers: [{
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            role: String,
            level: Number
        }],
        currentApprovalLevel: { type: Number, default: 0 },
        approvalStatus: {
            type: String,
            enum: ['pending', 'approved', 'rejected'],
            default: 'pending'
        },
        approvalHistory: [{
            approver: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            action: String,
            timestamp: Date,
            notes: String
        }]
    },

    validFrom: Date,
    validUntil: Date,

    metadata: {
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        lastModifiedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        notes: String,
        tags: [String]
    }
}, {
    timestamps: true
});

// Calculate price based on all applicable rules
pricingRuleSchema.methods.calculatePrice = function (basePrice, quantity, customer, orderValue) {
    let finalPrice = basePrice;
    let appliedDiscounts = [];

    // Apply tiered pricing
    if (this.ruleType === 'tiered' && this.tiers && this.tiers.length > 0) {
        const tier = this.tiers.find(t =>
            quantity >= t.minQuantity && (!t.maxQuantity || quantity <= t.maxQuantity)
        );
        if (tier) {
            finalPrice = tier.price || (basePrice * (1 - tier.discountPercent / 100));
            appliedDiscounts.push({ type: 'tiered', value: tier.discountPercent });
        }
    }

    // Apply loyalty discount
    if (this.loyaltyRules?.enabled && customer) {
        // Logic to determine customer loyalty tier
        // This would need customer's order history
    }

    // Apply seasonal discount
    if (this.seasonalRules?.enabled) {
        const now = new Date();
        const activeSeason = this.seasonalRules.seasons.find(s =>
            now >= s.startDate && now <= s.endDate
        );
        if (activeSeason) {
            finalPrice *= activeSeason.priceMultiplier || 1;
            if (activeSeason.discountPercent) {
                finalPrice *= (1 - activeSeason.discountPercent / 100);
            }
            appliedDiscounts.push({ type: 'seasonal', value: activeSeason.discountPercent });
        }
    }

    // Check margin guardrails
    if (this.marginControls?.enabled) {
        const margin = ((finalPrice - basePrice) / basePrice) * 100;
        if (margin < this.marginControls.minMarginPercent) {
            finalPrice = basePrice * (1 + this.marginControls.minMarginPercent / 100);
        }
    }

    return {
        finalPrice,
        appliedDiscounts,
        requiresApproval: this.marginControls?.requiresApproval?.enabled &&
            appliedDiscounts.some(d => d.value > this.marginControls.requiresApproval.threshold)
    };
};

module.exports = mongoose.model('PricingRule', pricingRuleSchema);
