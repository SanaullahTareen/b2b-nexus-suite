const mongoose = require('mongoose');

// Multi-Currency Contract Schema
const fxContractSchema = new mongoose.Schema({
    contract: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Contract'
    },
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order'
    },
    baseCurrency: {
        type: String,
        required: true,
        default: 'USD'
    },
    quoteCurrency: {
        type: String,
        required: true
    },
    contractType: {
        type: String,
        enum: ['spot', 'forward', 'option', 'swap'],
        default: 'spot'
    },
    amount: {
        type: Number,
        required: true
    },
    lockedRate: {
        type: Number,
        required: true
    },
    marketRate: Number,
    effectiveDate: {
        type: Date,
        default: Date.now
    },
    maturityDate: Date,
    status: {
        type: String,
        enum: ['active', 'executed', 'expired', 'cancelled'],
        default: 'active'
    },
    hedgeStrategy: {
        type: String,
        enum: ['full_hedge', 'partial_hedge', 'natural_hedge', 'no_hedge']
    },
    hedgePercentage: {
        type: Number,
        min: 0,
        max: 100
    },
    rateProvider: String,
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    metadata: mongoose.Schema.Types.Mixed
}, {
    timestamps: true
});

fxContractSchema.index({ contract: 1 });
fxContractSchema.index({ status: 1, maturityDate: 1 });

// FX Rate History Schema
const fxRateSchema = new mongoose.Schema({
    baseCurrency: {
        type: String,
        required: true
    },
    quoteCurrency: {
        type: String,
        required: true
    },
    rate: {
        type: Number,
        required: true
    },
    bid: Number,
    ask: Number,
    timestamp: {
        type: Date,
        default: Date.now
    },
    source: {
        type: String,
        default: 'market_data'
    },
    metadata: mongoose.Schema.Types.Mixed
}, {
    timestamps: true
});

fxRateSchema.index({ baseCurrency: 1, quoteCurrency: 1, timestamp: -1 });

// Currency Exposure Schema
const currencyExposureSchema = new mongoose.Schema({
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    currency: {
        type: String,
        required: true
    },
    exposureType: {
        type: String,
        enum: ['receivables', 'payables', 'net'],
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    baseAmount: Number, // Amount in base currency
    conversionRate: Number,
    exposureDate: {
        type: Date,
        default: Date.now
    },
    dueDate: Date,
    hedged: {
        type: Boolean,
        default: false
    },
    hedgeAmount: Number,
    hedgeContract: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'FxContract'
    },
    riskScore: {
        type: Number,
        min: 0,
        max: 100
    }
}, {
    timestamps: true
});

currencyExposureSchema.index({ company: 1, currency: 1 });
currencyExposureSchema.index({ exposureDate: -1 });

// FX Risk Analysis Schema
const fxRiskAnalysisSchema = new mongoose.Schema({
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    analysisDate: {
        type: Date,
        default: Date.now
    },
    period: {
        start: Date,
        end: Date
    },
    totalExposure: {
        type: Number,
        default: 0
    },
    hedgedExposure: {
        type: Number,
        default: 0
    },
    unhedgedExposure: {
        type: Number,
        default: 0
    },
    hedgeRatio: {
        type: Number,
        min: 0,
        max: 100
    },
    currencyBreakdown: [{
        currency: String,
        exposure: Number,
        hedged: Number,
        unhedged: Number,
        riskScore: Number
    }],
    valueAtRisk: {
        var95: Number, // 95% confidence
        var99: Number, // 99% confidence
        expectedShortfall: Number
    },
    sensitivityAnalysis: [{
        currency: String,
        rateChange: Number, // percentage
        impactOnProfit: Number
    }],
    recommendations: [{
        priority: String,
        action: String,
        estimatedImpact: Number,
        reasoning: String
    }],
    overallRiskScore: {
        type: Number,
        min: 0,
        max: 100
    }
}, {
    timestamps: true
});

fxRiskAnalysisSchema.index({ company: 1, analysisDate: -1 });

// FX Transaction Schema
const fxTransactionSchema = new mongoose.Schema({
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    transactionType: {
        type: String,
        enum: ['payment', 'receipt', 'conversion', 'hedge_execution'],
        required: true
    },
    fromCurrency: {
        type: String,
        required: true
    },
    toCurrency: {
        type: String,
        required: true
    },
    fromAmount: {
        type: Number,
        required: true
    },
    toAmount: {
        type: Number,
        required: true
    },
    exchangeRate: {
        type: Number,
        required: true
    },
    feeAmount: Number,
    feeCurrency: String,
    netAmount: Number,
    executionDate: {
        type: Date,
        default: Date.now
    },
    valueDate: Date,
    relatedOrder: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order'
    },
    relatedInvoice: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Invoice'
    },
    hedgeContract: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'FxContract'
    },
    status: {
        type: String,
        enum: ['pending', 'executed', 'settled', 'failed', 'cancelled'],
        default: 'pending'
    },
    executionReference: String,
    provider: String,
    profitLoss: Number, // P&L from hedging
    metadata: mongoose.Schema.Types.Mixed
}, {
    timestamps: true
});

fxTransactionSchema.index({ company: 1, executionDate: -1 });
fxTransactionSchema.index({ status: 1 });

// Currency Settings Schema
const currencySettingsSchema = new mongoose.Schema({
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    baseCurrency: {
        type: String,
        default: 'USD'
    },
    supportedCurrencies: [{
        code: String,
        name: String,
        symbol: String,
        active: Boolean
    }],
    hedgingPolicy: {
        enabled: Boolean,
        autoHedge: Boolean,
        hedgeThreshold: Number, // Minimum exposure to hedge
        defaultHedgeRatio: Number, // percentage
        allowedInstruments: [{
            type: String,
            enum: ['spot', 'forward', 'option', 'swap']
        }]
    },
    rateUpdateFrequency: {
        type: String,
        enum: ['realtime', 'hourly', 'daily'],
        default: 'hourly'
    },
    rateProviders: [{
        name: String,
        apiKey: String,
        priority: Number,
        active: Boolean
    }],
    riskLimits: {
        maxSingleExposure: Number,
        maxTotalExposure: Number,
        maxUnhedgedExposure: Number
    },
    notifications: {
        rateAlerts: Boolean,
        exposureAlerts: Boolean,
        hedgeExpiryAlerts: Boolean,
        alertThreshold: Number
    }
}, {
    timestamps: true
});

const FxContract = mongoose.model('FxContract', fxContractSchema);
const FxRate = mongoose.model('FxRate', fxRateSchema);
const CurrencyExposure = mongoose.model('CurrencyExposure', currencyExposureSchema);
const FxRiskAnalysis = mongoose.model('FxRiskAnalysis', fxRiskAnalysisSchema);
const FxTransaction = mongoose.model('FxTransaction', fxTransactionSchema);
const CurrencySettings = mongoose.model('CurrencySettings', currencySettingsSchema);

module.exports = {
    FxContract,
    FxRate,
    CurrencyExposure,
    FxRiskAnalysis,
    FxTransaction,
    CurrencySettings
};
