const {
    FxContract,
    FxRate,
    CurrencyExposure,
    FxRiskAnalysis,
    FxTransaction,
    CurrencySettings
} = require('../models/FxManagement');

// Lock FX Rate
exports.lockFxRate = async (req, res) => {
    try {
        const { contractId, orderId, baseCurrency, quoteCurrency, amount, contractType, maturityDate } = req.body;

        // Get current market rate
        const currentRate = await FxRate.findOne({
            baseCurrency,
            quoteCurrency
        }).sort({ timestamp: -1 });

        if (!currentRate) {
            return res.status(404).json({
                success: false,
                message: 'Exchange rate not available'
            });
        }

        const fxContract = new FxContract({
            contract: contractId,
            order: orderId,
            baseCurrency,
            quoteCurrency,
            contractType,
            amount,
            lockedRate: currentRate.rate,
            marketRate: currentRate.rate,
            maturityDate,
            createdBy: req.user.id
        });

        await fxContract.save();

        res.status(201).json({
            success: true,
            message: 'FX rate locked successfully',
            data: fxContract
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to lock FX rate',
            error: error.message
        });
    }
};

// Get FX Contracts
exports.getFxContracts = async (req, res) => {
    try {
        const { status, contractType } = req.query;
        const query = {};

        if (status) query.status = status;
        if (contractType) query.contractType = contractType;

        const contracts = await FxContract.find(query)
            .populate('contract')
            .populate('order')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: contracts.length,
            data: contracts
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch FX contracts',
            error: error.message
        });
    }
};

// Get Current FX Rates
exports.getCurrentRates = async (req, res) => {
    try {
        const { baseCurrency, quoteCurrency } = req.query;
        const query = {};

        if (baseCurrency) query.baseCurrency = baseCurrency;
        if (quoteCurrency) query.quoteCurrency = quoteCurrency;

        const rates = await FxRate.aggregate([
            { $match: query },
            { $sort: { timestamp: -1 } },
            {
                $group: {
                    _id: { base: '$baseCurrency', quote: '$quoteCurrency' },
                    rate: { $first: '$rate' },
                    bid: { $first: '$bid' },
                    ask: { $first: '$ask' },
                    timestamp: { $first: '$timestamp' }
                }
            }
        ]);

        res.json({
            success: true,
            count: rates.length,
            data: rates
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch rates',
            error: error.message
        });
    }
};

// Analyze Currency Exposure
exports.analyzeCurrencyExposure = async (req, res) => {
    try {
        const companyId = req.user.id;

        const exposures = await CurrencyExposure.find({ company: companyId });

        const analysis = {
            totalExposure: exposures.reduce((sum, e) => sum + e.amount, 0),
            hedged: exposures.filter(e => e.hedged).reduce((sum, e) => sum + e.amount, 0),
            unhedged: exposures.filter(e => !e.hedged).reduce((sum, e) => sum + e.amount, 0),
            byCurrency: {}
        };

        exposures.forEach(exp => {
            if (!analysis.byCurrency[exp.currency]) {
                analysis.byCurrency[exp.currency] = { total: 0, hedged: 0, unhedged: 0 };
            }
            analysis.byCurrency[exp.currency].total += exp.amount;
            if (exp.hedged) {
                analysis.byCurrency[exp.currency].hedged += exp.amount;
            } else {
                analysis.byCurrency[exp.currency].unhedged += exp.amount;
            }
        });

        res.json({
            success: true,
            data: analysis
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to analyze exposure',
            error: error.message
        });
    }
};

// Execute FX Transaction
exports.executeFxTransaction = async (req, res) => {
    try {
        const { fromCurrency, toCurrency, fromAmount, exchangeRate, transactionType } = req.body;

        const transaction = new FxTransaction({
            company: req.user.id,
            transactionType,
            fromCurrency,
            toCurrency,
            fromAmount,
            toAmount: fromAmount * exchangeRate,
            exchangeRate,
            executionDate: new Date()
        });

        await transaction.save();

        res.status(201).json({
            success: true,
            message: 'Transaction executed',
            data: transaction
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Transaction failed',
            error: error.message
        });
    }
};

// Get Currency Settings
exports.getCurrencySettings = async (req, res) => {
    try {
        let settings = await CurrencySettings.findOne({ company: req.user.id });

        if (!settings) {
            settings = new CurrencySettings({
                company: req.user.id,
                baseCurrency: 'USD',
                supportedCurrencies: [
                    { code: 'USD', name: 'US Dollar', symbol: '$', active: true },
                    { code: 'EUR', name: 'Euro', symbol: '€', active: true },
                    { code: 'GBP', name: 'British Pound', symbol: '£', active: true }
                ]
            });
            await settings.save();
        }

        res.json({
            success: true,
            data: settings
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch settings',
            error: error.message
        });
    }
};

// Update Currency Settings
exports.updateCurrencySettings = async (req, res) => {
    try {
        const settings = await CurrencySettings.findOneAndUpdate(
            { company: req.user.id },
            req.body,
            { new: true, upsert: true, runValidators: true }
        );

        res.json({
            success: true,
            message: 'Settings updated',
            data: settings
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to update settings',
            error: error.message
        });
    }
};
