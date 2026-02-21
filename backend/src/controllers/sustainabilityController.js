const {
    SustainabilityMetrics,
    SupplierEsgScore,
    CarbonCalculation,
    GreenLogistics
} = require('../models/Sustainability');

// Create Sustainability Metrics
exports.createMetrics = async (req, res) => {
    try {
        const metrics = new SustainabilityMetrics({
            ...req.body,
            company: req.user.id
        });

        await metrics.save();

        res.status(201).json({
            success: true,
            message: 'Metrics created',
            data: metrics
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to create metrics',
            error: error.message
        });
    }
};

// Get Sustainability Metrics
exports.getMetrics = async (req, res) => {
    try {
        const metrics = await SustainabilityMetrics.find({ company: req.user.id })
            .sort({ 'period.start': -1 });

        res.json({
            success: true,
            count: metrics.length,
            data: metrics
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch metrics',
            error: error.message
        });
    }
};

// Calculate Carbon Footprint
exports.calculateCarbon = async (req, res) => {
    try {
        const { calculationType, relatedEntity, transportation, manufacturing, packaging } = req.body;

        let totalEmissions = 0;

        // Calculate transportation emissions
        if (transportation) {
            transportation.forEach(t => {
                t.emissions = t.distance * t.weight * t.emissionFactor;
                totalEmissions += t.emissions;
            });
        }

        // Calculate manufacturing emissions
        if (manufacturing) {
            manufacturing.emissions = manufacturing.energyUsed * manufacturing.emissionFactor;
            totalEmissions += manufacturing.emissions;
        }

        // Calculate packaging emissions
        if (packaging && packaging.materials) {
            packaging.totalEmissions = packaging.materials.reduce((sum, m) => {
                m.emissions = m.weight * m.emissionFactor;
                return sum + m.emissions;
            }, 0);
            totalEmissions += packaging.totalEmissions;
        }

        const calculation = new CarbonCalculation({
            company: req.user.id,
            calculationType,
            relatedEntity,
            transportation,
            manufacturing,
            packaging,
            totalEmissions,
            netEmissions: totalEmissions,
            dataQuality: 'estimated'
        });

        await calculation.save();

        res.status(201).json({
            success: true,
            message: 'Carbon footprint calculated',
            data: calculation
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Calculation failed',
            error: error.message
        });
    }
};

// Get Carbon Calculations
exports.getCarbonCalculations = async (req, res) => {
    try {
        const { calculationType } = req.query;
        const query = { company: req.user.id };

        if (calculationType) query.calculationType = calculationType;

        const calculations = await CarbonCalculation.find(query)
            .sort({ calculationDate: -1 })
            .limit(100);

        res.json({
            success: true,
            count: calculations.length,
            data: calculations
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch calculations',
            error: error.message
        });
    }
};

// Assess Supplier ESG
exports.assessSupplierEsg = async (req, res) => {
    try {
        const { supplierId, environmental, social, governance } = req.body;

        const overallScore = (
            environmental.overallScore +
            social.overallScore +
            governance.overallScore
        ) / 3;

        let rating = 'C';
        if (overallScore >= 90) rating = 'A+';
        else if (overallScore >= 85) rating = 'A';
        else if (overallScore >= 80) rating = 'A-';
        else if (overallScore >= 75) rating = 'B+';
        else if (overallScore >= 70) rating = 'B';
        else if (overallScore >= 65) rating = 'B-';

        const esgScore = new SupplierEsgScore({
            supplier: supplierId,
            environmental,
            social,
            governance,
            overallScore,
            rating,
            riskLevel: overallScore >= 70 ? 'low' : overallScore >= 50 ? 'medium' : 'high'
        });

        await esgScore.save();

        res.status(201).json({
            success: true,
            message: 'ESG score assessed',
            data: esgScore
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Assessment failed',
            error: error.message
        });
    }
};

// Get Supplier ESG Scores
exports.getSupplierEsgScores = async (req, res) => {
    try {
        const { supplierId } = req.query;
        const query = {};

        if (supplierId) query.supplier = supplierId;

        const scores = await SupplierEsgScore.find(query)
            .populate('supplier', 'businessName')
            .sort({ assessmentDate: -1 });

        res.json({
            success: true,
            count: scores.length,
            data: scores
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch ESG scores',
            error: error.message
        });
    }
};

// Get Green Logistics Routes
exports.getGreenRoutes = async (req, res) => {
    try {
        const routes = await GreenLogistics.find({ recommended: true })
            .sort({ score: -1 });

        res.json({
            success: true,
            count: routes.length,
            data: routes
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch routes',
            error: error.message
        });
    }
};

// Sustainability Dashboard
exports.getDashboard = async (req, res) => {
    try {
        const latestMetrics = await SustainabilityMetrics.findOne({
            company: req.user.id
        }).sort({ 'period.start': -1 });

        const carbonTotal = await CarbonCalculation.aggregate([
            { $match: { company: req.user.id } },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$totalEmissions' },
                    count: { $sum: 1 }
                }
            }
        ]);

        res.json({
            success: true,
            data: {
                metrics: latestMetrics,
                carbonFootprint: carbonTotal[0] || { total: 0, count: 0 }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch dashboard',
            error: error.message
        });
    }
};
