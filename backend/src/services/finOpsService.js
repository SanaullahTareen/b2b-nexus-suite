const {
    WorkingCapitalMetrics,
    EarlyPaymentDiscount,
    CashFlowForecast,
    PaymentOptimization,
    CashPool
} = require('../models/FinOps');
const Invoice = require('../models/Invoice');
const Order = require('../models/Order');
const User = require('../models/User');

class FinOpsService {

    // Calculate Working Capital Metrics
    async calculateWorkingCapitalMetrics(companyId, startDate, endDate) {
        try {
            const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));

            // Get all invoices for the period
            const invoices = await Invoice.find({
                $or: [{ buyer: companyId }, { supplier: companyId }],
                createdAt: { $gte: startDate, $lte: endDate }
            });

            // Calculate Accounts Receivable (money owed to company)
            const receivables = invoices.filter(inv =>
                inv.supplier.toString() === companyId.toString() && inv.status !== 'paid'
            );
            const accountsReceivable = receivables.reduce((sum, inv) => sum + inv.total, 0);

            // Calculate Accounts Payable (money company owes)
            const payables = invoices.filter(inv =>
                inv.buyer.toString() === companyId.toString() && inv.status !== 'paid'
            );
            const accountsPayable = payables.reduce((sum, inv) => sum + inv.total, 0);

            // Calculate Revenue
            const revenue = invoices
                .filter(inv => inv.supplier.toString() === companyId.toString() && inv.status === 'paid')
                .reduce((sum, inv) => sum + inv.total, 0);

            // Calculate COGS (simplified - actual would come from accounting)
            const cogs = revenue * 0.7; // Assuming 70% cost ratio

            // Calculate DSO (Days Sales Outstanding)
            const dso = revenue > 0 ? (accountsReceivable / revenue) * days : 0;

            // Calculate DPO (Days Payable Outstanding)
            const dpo = cogs > 0 ? (accountsPayable / cogs) * days : 0;

            // Simplified DIO (Days Inventory Outstanding) - would need actual inventory data
            const dio = 30; // Placeholder

            // Calculate CCC (Cash Conversion Cycle)
            const ccc = dso + dio - dpo;

            // Determine trend
            const previousMetrics = await WorkingCapitalMetrics.findOne({
                company: companyId,
                'period.end': { $lt: startDate }
            }).sort({ 'period.end': -1 });

            let trend = 'stable';
            if (previousMetrics) {
                const cccChange = ((ccc - previousMetrics.ccc.value) / previousMetrics.ccc.value) * 100;
                if (cccChange < -10) trend = 'improving';
                if (cccChange > 10) trend = 'deteriorating';
            }

            // Calculate Current Assets and Liabilities (simplified)
            const currentAssets = accountsReceivable + 50000; // + cash + inventory
            const currentLiabilities = accountsPayable;

            const metrics = new WorkingCapitalMetrics({
                company: companyId,
                period: { start: startDate, end: endDate },
                dso: {
                    value: dso,
                    accountsReceivable,
                    revenue,
                    days
                },
                dpo: {
                    value: dpo,
                    accountsPayable,
                    cogs,
                    days
                },
                dio: {
                    value: dio,
                    inventory: 0, // Would come from inventory system
                    cogs,
                    days
                },
                ccc: {
                    value: ccc,
                    trend
                },
                currentRatio: {
                    value: currentLiabilities > 0 ? currentAssets / currentLiabilities : 0,
                    currentAssets,
                    currentLiabilities
                },
                quickRatio: {
                    value: currentLiabilities > 0 ? (currentAssets - 0) / currentLiabilities : 0, // -inventory
                    quickAssets: currentAssets,
                    currentLiabilities
                },
                workingCapital: {
                    value: currentAssets - currentLiabilities,
                    currentAssets,
                    currentLiabilities
                }
            });

            // Generate insights
            if (dso > 45) {
                metrics.insights.push({
                    type: 'risk',
                    category: 'receivables',
                    message: 'High DSO indicates slow collection. Consider tightening credit terms.',
                    impact: (dso - 45) * 1000,
                    priority: 'high'
                });
            }

            if (dpo < 30) {
                metrics.insights.push({
                    type: 'opportunity',
                    category: 'payables',
                    message: 'Low DPO. Negotiate longer payment terms to improve cash flow.',
                    impact: (45 - dpo) * 1000,
                    priority: 'medium'
                });
            }

            if (ccc > 60) {
                metrics.insights.push({
                    type: 'risk',
                    category: 'cash_cycle',
                    message: 'High cash conversion cycle ties up working capital.',
                    impact: ccc * 500,
                    priority: 'critical'
                });
            }

            // Industry benchmarks
            metrics.benchmarks = {
                industryAvg: {
                    dso: 40,
                    dpo: 45,
                    dio: 35,
                    ccc: 30
                },
                performanceVsIndustry: ccc < 30 ? 'outperforming' : ccc > 60 ? 'underperforming' : 'average'
            };

            await metrics.save();
            return metrics;
        } catch (error) {
            console.error('Error calculating working capital metrics:', error);
            throw error;
        }
    }

    // Generate Early Payment Discount Offers
    async generateEarlyPaymentOffer(invoiceId) {
        try {
            const invoice = await Invoice.findById(invoiceId).populate('buyer supplier');
            if (!invoice) throw new Error('Invoice not found');

            const invoiceAmount = invoice.total;
            const standardTerms = invoice.paymentTerms || 30;
            const standardDueDate = new Date(invoice.dueDate);

            // Generate multiple discount offers
            const offers = [
                { daysEarly: 10, discountPercentage: 2.0 },
                { daysEarly: 15, discountPercentage: 2.5 },
                { daysEarly: 20, discountPercentage: 3.0 },
                { daysEarly: 25, discountPercentage: 3.5 }
            ];

            const discountOffers = offers.map(offer => {
                const payByDate = new Date(standardDueDate);
                payByDate.setDate(payByDate.getDate() - offer.daysEarly);

                const discountAmount = (invoiceAmount * offer.discountPercentage) / 100;
                const netAmount = invoiceAmount - discountAmount;

                // Calculate annualized return (APR equivalent)
                const annualizedReturn = (offer.discountPercentage / offer.daysEarly) * 365;

                return {
                    daysEarly: offer.daysEarly,
                    discountPercentage: offer.discountPercentage,
                    discountAmount,
                    payByDate,
                    netAmount,
                    savings: discountAmount,
                    annualizedReturn
                };
            });

            // Recommend the best offer based on company's cash position
            const recommendedOffer = discountOffers[1]; // 15 days early, 2.5% discount

            const earlyPayment = new EarlyPaymentDiscount({
                invoice: invoiceId,
                buyer: invoice.buyer._id,
                supplier: invoice.supplier._id,
                invoiceAmount,
                standardPaymentTerms: standardTerms,
                standardDueDate,
                discountOffers,
                recommendedOffer: {
                    ...recommendedOffer,
                    reasoning: 'Optimal balance between cash flow and savings. APR equivalent exceeds typical investment returns.'
                },
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days to accept
            });

            await earlyPayment.save();
            return earlyPayment;
        } catch (error) {
            console.error('Error generating early payment offer:', error);
            throw error;
        }
    }

    // Accept Early Payment Discount
    async acceptEarlyPaymentOffer(offerId, selectedDaysEarly) {
        try {
            const offer = await EarlyPaymentDiscount.findById(offerId);
            if (!offer) throw new Error('Offer not found');
            if (offer.status !== 'offered') throw new Error('Offer is no longer available');
            if (new Date() > offer.expiresAt) throw new Error('Offer has expired');

            const selectedOffer = offer.discountOffers.find(o => o.daysEarly === selectedDaysEarly);
            if (!selectedOffer) throw new Error('Invalid offer selection');

            offer.status = 'accepted';
            offer.acceptedOffer = {
                ...selectedOffer,
                acceptedAt: new Date()
            };

            await offer.save();

            // Update invoice with new payment amount and due date
            await Invoice.findByIdAndUpdate(offer.invoice, {
                total: selectedOffer.netAmount,
                dueDate: selectedOffer.payByDate,
                earlyPaymentDiscount: selectedOffer.discountAmount
            });

            return offer;
        } catch (error) {
            console.error('Error accepting early payment offer:', error);
            throw error;
        }
    }

    // Generate Cash Flow Forecast
    async generateCashFlowForecast(companyId, horizon = 'monthly', periods = 6) {
        try {
            const forecastDate = new Date();
            const periodData = [];

            let currentDate = new Date();
            let openingBalance = 100000; // Would come from accounting system

            for (let i = 0; i < periods; i++) {
                const periodStart = new Date(currentDate);
                const periodEnd = new Date(currentDate);

                if (horizon === 'weekly') {
                    periodEnd.setDate(periodEnd.getDate() + 7);
                } else if (horizon === 'monthly') {
                    periodEnd.setMonth(periodEnd.getMonth() + 1);
                } else {
                    periodEnd.setMonth(periodEnd.getMonth() + 3);
                }

                // Get invoices due in this period (inflows)
                const dueInvoices = await Invoice.find({
                    supplier: companyId,
                    dueDate: { $gte: periodStart, $lte: periodEnd },
                    status: { $ne: 'paid' }
                });

                const customerPayments = dueInvoices.reduce((sum, inv) => sum + inv.total, 0);

                // Get invoices to pay in this period (outflows)
                const payableInvoices = await Invoice.find({
                    buyer: companyId,
                    dueDate: { $gte: periodStart, $lte: periodEnd },
                    status: { $ne: 'paid' }
                });

                const supplierPayments = payableInvoices.reduce((sum, inv) => sum + inv.total, 0);

                // Estimate other expenses
                const operatingExpenses = 20000; // Would come from budgeting system

                const inflows = {
                    customerPayments,
                    otherIncome: 5000,
                    total: customerPayments + 5000
                };

                const outflows = {
                    supplierPayments,
                    operatingExpenses,
                    capitalExpenditure: 0,
                    taxPayments: 0,
                    debtService: 0,
                    other: 0,
                    total: supplierPayments + operatingExpenses
                };

                const netCashFlow = inflows.total - outflows.total;
                const closingBalance = openingBalance + netCashFlow;

                // Confidence decreases for future periods
                const confidence = Math.max(0.5, 1 - (i * 0.1));

                periodData.push({
                    periodStart,
                    periodEnd,
                    openingBalance,
                    inflows,
                    outflows,
                    netCashFlow,
                    closingBalance,
                    confidence
                });

                openingBalance = closingBalance;
                currentDate = new Date(periodEnd);
            }

            // Generate scenarios
            const baseScenario = periodData[periodData.length - 1].closingBalance;
            const scenarios = [
                {
                    name: 'Base Case',
                    type: 'base',
                    description: 'Expected scenario based on current trends',
                    projectedBalance: baseScenario,
                    probability: 0.6
                },
                {
                    name: 'Optimistic',
                    type: 'optimistic',
                    description: 'Faster collection, higher sales',
                    projectedBalance: baseScenario * 1.2,
                    probability: 0.2
                },
                {
                    name: 'Pessimistic',
                    type: 'pessimistic',
                    description: 'Slower collection, increased costs',
                    projectedBalance: baseScenario * 0.8,
                    probability: 0.15
                },
                {
                    name: 'Stress Test',
                    type: 'stress',
                    description: 'Major customer default or supply shock',
                    projectedBalance: baseScenario * 0.5,
                    probability: 0.05
                }
            ];

            const forecast = new CashFlowForecast({
                company: companyId,
                forecastDate,
                horizon,
                periods: periodData,
                scenarios,
                risks: [
                    {
                        description: 'Customer payment delays',
                        impact: 50000,
                        probability: 0.3,
                        mitigation: 'Implement stricter credit control'
                    },
                    {
                        description: 'Unexpected expenses',
                        impact: 30000,
                        probability: 0.4,
                        mitigation: 'Maintain emergency reserve'
                    }
                ],
                recommendations: this.generateCashFlowRecommendations(periodData)
            });

            await forecast.save();
            return forecast;
        } catch (error) {
            console.error('Error generating cash flow forecast:', error);
            throw error;
        }
    }

    generateCashFlowRecommendations(periods) {
        const recommendations = [];

        // Check for negative cash flow periods
        const negativeperiods = periods.filter(p => p.closingBalance < 0);
        if (negativeperiods.length > 0) {
            recommendations.push({
                action: 'Arrange credit facility or factoring',
                priority: 'critical',
                expectedImpact: Math.abs(Math.min(...periods.map(p => p.closingBalance))),
                timeline: 'immediate'
            });
        }

        // Check for low closing balances
        const lowBalancePeriods = periods.filter(p => p.closingBalance < 50000 && p.closingBalance > 0);
        if (lowBalancePeriods.length > 0) {
            recommendations.push({
                action: 'Accelerate receivables collection',
                priority: 'high',
                expectedImpact: 30000,
                timeline: 'within 2 weeks'
            });
        }

        // Check for consistent positive cash flow
        const allPositive = periods.every(p => p.netCashFlow > 0);
        if (allPositive) {
            recommendations.push({
                action: 'Consider investing surplus cash',
                priority: 'medium',
                expectedImpact: 10000,
                timeline: 'within 1 month'
            });
        }

        return recommendations;
    }

    // Optimize payment schedule
    async optimizePaymentSchedule(companyId) {
        try {
            const analysisDate = new Date();

            // Get all unpaid invoices
            const payables = await Invoice.find({
                buyer: companyId,
                status: { $ne: 'paid' }
            }).populate('supplier').sort({ dueDate: 1 });

            const upcomingPayments = [];
            let totalPayable = 0;
            let totalSavings = 0;

            for (const invoice of payables) {
                const daysUntilDue = Math.ceil((invoice.dueDate - new Date()) / (1000 * 60 * 60 * 24));

                // Check for early payment discount
                const earlyPaymentOffer = await EarlyPaymentDiscount.findOne({
                    invoice: invoice._id,
                    status: 'offered'
                });

                let recommendedAction = 'pay_on_time';
                let reasoning = 'No early payment discount available';
                let potentialSavings = 0;

                if (earlyPaymentOffer && daysUntilDue > 10) {
                    const bestOffer = earlyPaymentOffer.discountOffers
                        .sort((a, b) => b.annualizedReturn - a.annualizedReturn)[0];

                    if (bestOffer.annualizedReturn > 15) { // If APR > 15%
                        recommendedAction = 'pay_early';
                        reasoning = `Early payment yields ${bestOffer.annualizedReturn.toFixed(2)}% APR equivalent`;
                        potentialSavings = bestOffer.savings;
                        totalSavings += potentialSavings;
                    }
                } else if (daysUntilDue < 0) {
                    recommendedAction = 'negotiate_extension';
                    reasoning = 'Invoice overdue - negotiate to avoid penalties';
                }

                totalPayable += invoice.total;

                upcomingPayments.push({
                    invoice: invoice._id,
                    supplier: invoice.supplier._id,
                    amount: invoice.total,
                    dueDate: invoice.dueDate,
                    earlyPaymentDiscount: potentialSavings,
                    recommendedAction,
                    reasoning,
                    potentialSavings
                });
            }

            // Calculate current cash position (simplified)
            const cashPosition = {
                current: 150000, // Would come from accounting
                projected: 180000,
                minimumRequired: 50000
            };

            const optimization = new PaymentOptimization({
                company: companyId,
                analysisDate,
                totalPayables: totalPayable,
                upcomingPayments,
                cashPosition,
                optimization: {
                    totalPayable,
                    optimizedTotal: totalPayable - totalSavings,
                    totalSavings,
                    savingsPercentage: (totalSavings / totalPayable) * 100
                },
                strategies: [
                    {
                        name: 'Early Payment Discounts',
                        description: 'Take advantage of supplier discounts',
                        impact: totalSavings,
                        feasibility: 'high'
                    },
                    {
                        name: 'Payment Prioritization',
                        description: 'Pay critical suppliers first',
                        impact: 5000,
                        feasibility: 'medium'
                    }
                ]
            });

            await optimization.save();
            return optimization;
        } catch (error) {
            console.error('Error optimizing payment schedule:', error);
            throw error;
        }
    }
}

module.exports = new FinOpsService();
