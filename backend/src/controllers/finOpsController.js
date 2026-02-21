const finOpsService = require('../services/finOpsService');
const {
    WorkingCapitalMetrics,
    EarlyPaymentDiscount,
    CashFlowForecast,
    PaymentOptimization
} = require('../models/FinOps');

// Get Working Capital Metrics
exports.getWorkingCapitalMetrics = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const companyId = req.user.id;

        let metrics;

        if (startDate && endDate) {
            // Calculate new metrics
            metrics = await finOpsService.calculateWorkingCapitalMetrics(
                companyId,
                new Date(startDate),
                new Date(endDate)
            );
        } else {
            // Get latest metrics
            metrics = await WorkingCapitalMetrics.findOne({ company: companyId })
                .sort({ 'period.end': -1 });
        }

        res.json({
            success: true,
            data: metrics
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch working capital metrics',
            error: error.message
        });
    }
};

// Calculate metrics for period
exports.calculateMetrics = async (req, res) => {
    try {
        const { startDate, endDate } = req.body;
        const companyId = req.user.id;

        const metrics = await finOpsService.calculateWorkingCapitalMetrics(
            companyId,
            new Date(startDate),
            new Date(endDate)
        );

        res.json({
            success: true,
            message: 'Metrics calculated successfully',
            data: metrics
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to calculate metrics',
            error: error.message
        });
    }
};

// Generate early payment discount offer
exports.generateEarlyPaymentOffer = async (req, res) => {
    try {
        const { invoiceId } = req.body;

        const offer = await finOpsService.generateEarlyPaymentOffer(invoiceId);

        res.status(201).json({
            success: true,
            message: 'Early payment offer generated',
            data: offer
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to generate offer',
            error: error.message
        });
    }
};

// Get early payment offers
exports.getEarlyPaymentOffers = async (req, res) => {
    try {
        const { status } = req.query;
        const userId = req.user.id;

        const query = {
            $or: [{ buyer: userId }, { supplier: userId }]
        };

        if (status) query.status = status;

        const offers = await EarlyPaymentDiscount.find(query)
            .populate('invoice')
            .populate('buyer', 'businessName')
            .populate('supplier', 'businessName')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: offers.length,
            data: offers
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch offers',
            error: error.message
        });
    }
};

// Accept early payment offer
exports.acceptEarlyPaymentOffer = async (req, res) => {
    try {
        const { offerId, daysEarly } = req.body;

        const offer = await finOpsService.acceptEarlyPaymentOffer(offerId, daysEarly);

        res.json({
            success: true,
            message: 'Offer accepted successfully',
            data: offer
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to accept offer',
            error: error.message
        });
    }
};

// Decline early payment offer
exports.declineEarlyPaymentOffer = async (req, res) => {
    try {
        const { offerId } = req.params;

        const offer = await EarlyPaymentDiscount.findById(offerId);
        if (!offer) {
            return res.status(404).json({
                success: false,
                message: 'Offer not found'
            });
        }

        offer.status = 'declined';
        offer.opportunityCost = offer.recommendedOffer.savings;
        await offer.save();

        res.json({
            success: true,
            message: 'Offer declined'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to decline offer',
            error: error.message
        });
    }
};

// Generate cash flow forecast
exports.generateCashFlowForecast = async (req, res) => {
    try {
        const { horizon, periods } = req.body;
        const companyId = req.user.id;

        const forecast = await finOpsService.generateCashFlowForecast(
            companyId,
            horizon || 'monthly',
            periods || 6
        );

        res.status(201).json({
            success: true,
            message: 'Cash flow forecast generated',
            data: forecast
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to generate forecast',
            error: error.message
        });
    }
};

// Get cash flow forecasts
exports.getCashFlowForecasts = async (req, res) => {
    try {
        const companyId = req.user.id;

        const forecasts = await CashFlowForecast.find({ company: companyId })
            .sort({ forecastDate: -1 })
            .limit(10);

        res.json({
            success: true,
            count: forecasts.length,
            data: forecasts
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch forecasts',
            error: error.message
        });
    }
};

// Optimize payment schedule
exports.optimizePaymentSchedule = async (req, res) => {
    try {
        const companyId = req.user.id;

        const optimization = await finOpsService.optimizePaymentSchedule(companyId);

        res.json({
            success: true,
            message: 'Payment schedule optimized',
            data: optimization
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to optimize schedule',
            error: error.message
        });
    }
};

// Get payment optimization history
exports.getPaymentOptimizations = async (req, res) => {
    try {
        const companyId = req.user.id;

        const optimizations = await PaymentOptimization.find({ company: companyId })
            .sort({ analysisDate: -1 })
            .limit(10);

        res.json({
            success: true,
            count: optimizations.length,
            data: optimizations
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch optimizations',
            error: error.message
        });
    }
};

// Get FinOps Dashboard Summary
exports.getFinOpsDashboard = async (req, res) => {
    try {
        const companyId = req.user.id;

        // Get latest metrics
        const metrics = await WorkingCapitalMetrics.findOne({ company: companyId })
            .sort({ 'period.end': -1 });

        // Get active early payment offers
        const activeOffers = await EarlyPaymentDiscount.find({
            buyer: companyId,
            status: 'offered',
            expiresAt: { $gt: new Date() }
        });

        const potentialSavings = activeOffers.reduce((sum, offer) =>
            sum + (offer.recommendedOffer?.savings || 0), 0
        );

        // Get latest forecast
        const forecast = await CashFlowForecast.findOne({ company: companyId })
            .sort({ forecastDate: -1 });

        // Get latest optimization
        const optimization = await PaymentOptimization.findOne({ company: companyId })
            .sort({ analysisDate: -1 });

        res.json({
            success: true,
            data: {
                workingCapital: metrics,
                earlyPayment: {
                    activeOffers: activeOffers.length,
                    potentialSavings,
                    offers: activeOffers.slice(0, 5)
                },
                cashFlow: forecast,
                paymentOptimization: optimization
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch dashboard data',
            error: error.message
        });
    }
};
