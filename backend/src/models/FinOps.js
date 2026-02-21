const mongoose = require('mongoose');

const workingCapitalMetricsSchema = new mongoose.Schema({
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    period: {
        start: {
            type: Date,
            required: true
        },
        end: {
            type: Date,
            required: true
        }
    },
    // Days Sales Outstanding - how long to collect receivables
    dso: {
        value: Number,
        accountsReceivable: Number,
        revenue: Number,
        days: Number
    },
    // Days Payable Outstanding - how long to pay suppliers
    dpo: {
        value: Number,
        accountsPayable: Number,
        cogs: Number, // Cost of Goods Sold
        days: Number
    },
    // Days Inventory Outstanding - how long inventory sits
    dio: {
        value: Number,
        inventory: Number,
        cogs: Number,
        days: Number
    },
    // Cash Conversion Cycle = DSO + DIO - DPO
    ccc: {
        value: Number,
        trend: {
            type: String,
            enum: ['improving', 'stable', 'deteriorating']
        }
    },
    // Current Ratio
    currentRatio: {
        value: Number,
        currentAssets: Number,
        currentLiabilities: Number
    },
    // Quick Ratio (Acid Test)
    quickRatio: {
        value: Number,
        quickAssets: Number,
        currentLiabilities: Number
    },
    // Working Capital
    workingCapital: {
        value: Number,
        currentAssets: Number,
        currentLiabilities: Number
    },
    // Cash Flow
    cashFlow: {
        operating: Number,
        investing: Number,
        financing: Number,
        net: Number
    },
    insights: [{
        type: {
            type: String,
            enum: ['opportunity', 'risk', 'recommendation']
        },
        category: String,
        message: String,
        impact: Number,
        priority: String
    }],
    benchmarks: {
        industryAvg: {
            dso: Number,
            dpo: Number,
            dio: Number,
            ccc: Number
        },
        performanceVsIndustry: String
    }
}, {
    timestamps: true
});

workingCapitalMetricsSchema.index({ company: 1, 'period.start': -1 });

const earlyPaymentDiscountSchema = new mongoose.Schema({
    invoice: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Invoice',
        required: true
    },
    buyer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    supplier: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    invoiceAmount: {
        type: Number,
        required: true
    },
    standardPaymentTerms: {
        type: Number, // days
        required: true
    },
    standardDueDate: {
        type: Date,
        required: true
    },
    discountOffers: [{
        daysEarly: Number,
        discountPercentage: Number,
        discountAmount: Number,
        payByDate: Date,
        netAmount: Number,
        savings: Number,
        annualizedReturn: Number // APR equivalent
    }],
    recommendedOffer: {
        daysEarly: Number,
        discountPercentage: Number,
        discountAmount: Number,
        netAmount: Number,
        reasoning: String
    },
    status: {
        type: String,
        enum: ['offered', 'accepted', 'declined', 'expired'],
        default: 'offered'
    },
    acceptedOffer: {
        daysEarly: Number,
        discountPercentage: Number,
        discountAmount: Number,
        payByDate: Date,
        acceptedAt: Date
    },
    actualPaymentDate: Date,
    actualSavings: Number,
    opportunityCost: Number, // if declined
    expiresAt: Date
}, {
    timestamps: true
});

earlyPaymentDiscountSchema.index({ invoice: 1 });
earlyPaymentDiscountSchema.index({ buyer: 1, status: 1 });
earlyPaymentDiscountSchema.index({ supplier: 1, status: 1 });
earlyPaymentDiscountSchema.index({ expiresAt: 1 });

const cashFlowForecastSchema = new mongoose.Schema({
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    forecastDate: {
        type: Date,
        required: true
    },
    horizon: {
        type: String,
        enum: ['weekly', 'monthly', 'quarterly'],
        default: 'monthly'
    },
    periods: [{
        periodStart: Date,
        periodEnd: Date,
        openingBalance: Number,
        inflows: {
            customerPayments: Number,
            otherIncome: Number,
            total: Number
        },
        outflows: {
            supplierPayments: Number,
            operatingExpenses: Number,
            capitalExpenditure: Number,
            taxPayments: Number,
            debtService: Number,
            other: Number,
            total: Number
        },
        netCashFlow: Number,
        closingBalance: Number,
        confidence: Number // 0-1 score
    }],
    scenarios: [{
        name: String,
        description: String,
        type: {
            type: String,
            enum: ['base', 'optimistic', 'pessimistic', 'stress']
        },
        assumptions: mongoose.Schema.Types.Mixed,
        projectedBalance: Number,
        probability: Number
    }],
    risks: [{
        description: String,
        impact: Number,
        probability: Number,
        mitigation: String
    }],
    recommendations: [{
        action: String,
        priority: String,
        expectedImpact: Number,
        timeline: String
    }],
    accuracy: {
        lastPeriodForecast: Number,
        actualResult: Number,
        variance: Number,
        variancePercentage: Number
    }
}, {
    timestamps: true
});

cashFlowForecastSchema.index({ company: 1, forecastDate: -1 });

const paymentOptimizationSchema = new mongoose.Schema({
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    analysisDate: Date,
    totalPayables: Number,
    upcomingPayments: [{
        invoice: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Invoice'
        },
        supplier: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        amount: Number,
        dueDate: Date,
        earlyPaymentDiscount: Number,
        recommendedAction: {
            type: String,
            enum: ['pay_early', 'pay_on_time', 'negotiate_extension']
        },
        reasoning: String,
        potentialSavings: Number
    }],
    cashPosition: {
        current: Number,
        projected: Number,
        minimumRequired: Number
    },
    optimization: {
        totalPayable: Number,
        optimizedTotal: Number,
        totalSavings: Number,
        savingsPercentage: Number
    },
    strategies: [{
        name: String,
        description: String,
        impact: Number,
        feasibility: String
    }]
}, {
    timestamps: true
});

paymentOptimizationSchema.index({ company: 1, analysisDate: -1 });

const cashPoolSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    accounts: [{
        accountId: String,
        accountName: String,
        accountType: {
            type: String,
            enum: ['operating', 'reserve', 'investment', 'escrow']
        },
        balance: Number,
        currency: String,
        lastUpdated: Date
    }],
    totalBalance: Number,
    allocations: [{
        purpose: String,
        amount: Number,
        percentage: Number,
        priority: Number
    }],
    rules: [{
        trigger: String,
        condition: mongoose.Schema.Types.Mixed,
        action: String,
        active: Boolean
    }],
    sweepConfig: {
        enabled: Boolean,
        frequency: String,
        targetAccount: String,
        minimumBalance: Number
    }
}, {
    timestamps: true
});

cashPoolSchema.index({ company: 1 });

const WorkingCapitalMetrics = mongoose.model('WorkingCapitalMetrics', workingCapitalMetricsSchema);
const EarlyPaymentDiscount = mongoose.model('EarlyPaymentDiscount', earlyPaymentDiscountSchema);
const CashFlowForecast = mongoose.model('CashFlowForecast', cashFlowForecastSchema);
const PaymentOptimization = mongoose.model('PaymentOptimization', paymentOptimizationSchema);
const CashPool = mongoose.model('CashPool', cashPoolSchema);

module.exports = {
    WorkingCapitalMetrics,
    EarlyPaymentDiscount,
    CashFlowForecast,
    PaymentOptimization,
    CashPool
};
