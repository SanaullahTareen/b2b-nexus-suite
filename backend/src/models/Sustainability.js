const mongoose = require('mongoose');

// Sustainability Metrics Schema
const sustainabilityMetricsSchema = new mongoose.Schema({
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    period: {
        start: Date,
        end: Date
    },
    // Carbon Footprint
    carbonFootprint: {
        scope1: Number, // Direct emissions
        scope2: Number, // Indirect from electricity
        scope3: Number, // Supply chain emissions
        total: Number,
        unit: {
            type: String,
            default: 'tonnes CO2e'
        },
        calculationMethod: String,
        verifiedBy: String,
        verificationDate: Date
    },
    // Energy Consumption
    energy: {
        renewable: Number,
        nonRenewable: Number,
        total: Number,
        renewablePercentage: Number,
        unit: {
            type: String,
            default: 'kWh'
        }
    },
    // Water Usage
    water: {
        consumption: Number,
        recycled: Number,
        discharged: Number,
        unit: {
            type: String,
            default: 'cubic meters'
        }
    },
    // Waste Management
    waste: {
        generated: Number,
        recycled: Number,
        landfill: Number,
        incinerated: Number,
        recyclingRate: Number,
        unit: {
            type: String,
            default: 'tonnes'
        }
    },
    // Social Metrics
    social: {
        employeeCount: Number,
        femalePercentage: Number,
        diversityScore: Number,
        trainingHours: Number,
        safetyIncidents: Number,
        communityInvestment: Number
    },
    // Governance
    governance: {
        boardIndependence: Number,
        ethicsTraining: Boolean,
        whistleblowerProtection: Boolean,
        antiCorruptionPolicy: Boolean,
        transparencyScore: Number
    },
    // Overall Scores
    esgScore: {
        environmental: Number,
        social: Number,
        governance: Number,
        overall: Number
    },
    // Targets & Goals
    targets: [{
        category: String,
        metric: String,
        baseline: Number,
        target: Number,
        targetDate: Date,
        progress: Number,
        status: String
    }],
    certifications: [{
        name: String,
        type: String,
        issueDate: Date,
        expiryDate: Date,
        documentUrl: String
    }]
}, {
    timestamps: true
});

sustainabilityMetricsSchema.index({ company: 1, 'period.start': -1 });

// Supplier ESG Score Schema
const supplierEsgScoreSchema = new mongoose.Schema({
    supplier: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    assessmentDate: {
        type: Date,
        default: Date.now
    },
    assessmentVersion: String,
    // Environmental Score
    environmental: {
        carbonManagement: Number,
        energyEfficiency: Number,
        waterManagement: Number,
        wasteManagement: Number,
        pollutionPrevention: Number,
        biodiversity: Number,
        overallScore: Number
    },
    // Social Score
    social: {
        laborPractices: Number,
        healthSafety: Number,
        humanRights: Number,
        diversityInclusion: Number,
        communityRelations: Number,
        supplyChainLabor: Number,
        overallScore: Number
    },
    // Governance Score
    governance: {
        boardStructure: Number,
        ethicsCompliance: Number,
        riskManagement: Number,
        transparency: Number,
        anticorruption: Number,
        dataPrivacy: Number,
        overallScore: Number
    },
    // Overall ESG Score
    overallScore: {
        type: Number,
        min: 0,
        max: 100
    },
    rating: {
        type: String,
        enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F']
    },
    riskLevel: {
        type: String,
        enum: ['negligible', 'low', 'medium', 'high', 'severe']
    },
    // Supporting Data
    dataPoints: [{
        category: String,
        metric: String,
        value: mongoose.Schema.Types.Mixed,
        source: String,
        verificationStatus: String
    }],
    strengths: [String],
    weaknesses: [String],
    recommendations: [String],
    comparisonToIndustry: {
        industryAverage: Number,
        percentile: Number
    },
    trend: {
        type: String,
        enum: ['improving', 'stable', 'declining']
    },
    previousScore: Number,
    nextReviewDate: Date
}, {
    timestamps: true
});

supplierEsgScoreSchema.index({ supplier: 1, assessmentDate: -1 });
supplierEsgScoreSchema.index({ overallScore: -1 });

// Carbon Footprint Calculation Schema
const carbonCalculationSchema = new mongoose.Schema({
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    calculationType: {
        type: String,
        enum: ['order', 'shipment', 'product', 'facility', 'period'],
        required: true
    },
    relatedEntity: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'calculationType'
    },
    // Transportation Emissions
    transportation: [{
        mode: {
            type: String,
            enum: ['air', 'sea', 'rail', 'road', 'multimodal']
        },
        distance: Number,
        weight: Number,
        emissionFactor: Number,
        emissions: Number
    }],
    // Manufacturing Emissions
    manufacturing: {
        energyUsed: Number,
        emissionFactor: Number,
        emissions: Number
    },
    // Packaging Emissions
    packaging: {
        materials: [{
            type: String,
            weight: Number,
            emissionFactor: Number,
            emissions: Number
        }],
        totalEmissions: Number
    },
    // Total Emissions
    totalEmissions: {
        type: Number,
        required: true
    },
    unit: {
        type: String,
        default: 'kg CO2e'
    },
    calculationDate: {
        type: Date,
        default: Date.now
    },
    methodology: String,
    dataQuality: {
        type: String,
        enum: ['measured', 'estimated', 'modeled']
    },
    offsetPurchased: Boolean,
    offsetAmount: Number,
    offsetProvider: String,
    netEmissions: Number
}, {
    timestamps: true
});

carbonCalculationSchema.index({ company: 1, calculationDate: -1 });
carbonCalculationSchema.index({ calculationType: 1, relatedEntity: 1 });

// Green Logistics Route Schema
const greenLogisticsSchema = new mongoose.Schema({
    routeName: String,
    origin: {
        address: String,
        coordinates: {
            lat: Number,
            lng: Number
        }
    },
    destination: {
        address: String,
        coordinates: {
            lat: Number,
            lng: Number
        }
    },
    transportModes: [{
        mode: String,
        distance: Number,
        carbonIntensity: Number, // kg CO2e per km
        cost: Number,
        duration: Number // hours
    }],
    // Route Comparisons
    conventionalRoute: {
        distance: Number,
        emissions: Number,
        cost: Number,
        duration: Number
    },
    greenRoute: {
        distance: Number,
        emissions: Number,
        cost: Number,
        duration: Number
    },
    savings: {
        emissions: Number,
        emissionsPercentage: Number,
        cost: Number,
        costPercentage: Number
    },
    score: {
        type: Number,
        min: 0,
        max: 100
    },
    recommended: Boolean,
    usageCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

const SustainabilityMetrics = mongoose.model('SustainabilityMetrics', sustainabilityMetricsSchema);
const SupplierEsgScore = mongoose.model('SupplierEsgScore', supplierEsgScoreSchema);
const CarbonCalculation = mongoose.model('CarbonCalculation', carbonCalculationSchema);
const GreenLogistics = mongoose.model('GreenLogistics', greenLogisticsSchema);

module.exports = {
    SustainabilityMetrics,
    SupplierEsgScore,
    CarbonCalculation,
    GreenLogistics
};
