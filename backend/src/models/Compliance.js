const mongoose = require('mongoose');

const complianceSchema = new mongoose.Schema({
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    // Overall compliance score
    overallScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    lastAssessmentDate: Date,
    nextAssessmentDate: Date,

    // Certifications
    certifications: [{
        name: String,
        type: {
            type: String,
            enum: ['ISO', 'quality', 'environmental', 'safety', 'security', 'industry_specific', 'other']
        },
        number: String,
        issuingBody: String,
        issueDate: Date,
        expiryDate: Date,
        status: {
            type: String,
            enum: ['active', 'expired', 'pending_renewal', 'suspended'],
            default: 'active'
        },
        documentUrl: String,
        verified: Boolean,
        verifiedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        verifiedDate: Date
    }],

    // ESG (Environmental, Social, Governance) scoring
    esg: {
        overall: { type: Number, min: 0, max: 100 },
        environmental: {
            score: Number,
            carbonFootprint: Number,
            wasteManagement: Number,
            energyEfficiency: Number,
            waterUsage: Number,
            recyclablePackaging: Boolean,
            renewableEnergy: Boolean
        },
        social: {
            score: Number,
            laborPractices: Number,
            safetyStandards: Number,
            communityEngagement: Number,
            diversityInclusion: Number,
            fairWages: Boolean,
            noChildLabor: Boolean
        },
        governance: {
            score: Number,
            transparency: Number,
            ethics: Number,
            boardDiversity: Number,
            anticorruption: Boolean,
            complianceProgram: Boolean
        },
        lastUpdated: Date
    },

    // Financial health
    financial: {
        creditRating: String,
        creditScore: Number,
        dAndBRating: String, // Dun & Bradstreet
        financialStability: {
            type: String,
            enum: ['excellent', 'good', 'fair', 'poor', 'at_risk']
        },
        annualRevenue: Number,
        yearEstablished: Number,
        lastAuditDate: Date,
        bankruptcyRisk: {
            type: String,
            enum: ['low', 'medium', 'high']
        }
    },

    // Regulatory compliance
    regulatory: {
        countryCompliance: [{
            country: String,
            compliant: Boolean,
            regulations: [String],
            lastVerified: Date
        }],
        industryStandards: [{
            standard: String,
            compliant: Boolean,
            certificationNumber: String
        }],
        exportLicenses: [{
            country: String,
            licenseNumber: String,
            expiryDate: Date
        }],
        dataProtection: {
            gdprCompliant: Boolean,
            ccpaCompliant: Boolean,
            dataPrivacyPolicy: String
        }
    },

    // Ethical sourcing
    ethicalSourcing: {
        conflictMinerals: {
            compliant: Boolean,
            declaration: String,
            lastUpdated: Date
        },
        supplierCodeOfConduct: {
            signed: Boolean,
            date: Date,
            documentUrl: String
        },
        auditTrails: [{
            auditDate: Date,
            auditType: String,
            auditor: String,
            findings: String,
            score: Number,
            reportUrl: String
        }]
    },

    // Performance metrics
    performance: {
        onTimeDelivery: {
            score: Number,
            totalOrders: Number,
            onTimeOrders: Number,
            percentage: Number
        },
        qualityScore: {
            score: Number,
            defectRate: Number,
            returnRate: Number,
            rejectionRate: Number
        },
        responsiveness: {
            score: Number,
            avgResponseTime: Number, // hours
            communicationRating: Number
        },
        customerSatisfaction: {
            score: Number,
            totalReviews: Number,
            averageRating: Number
        }
    },

    // Insurance and liability
    insurance: [{
        type: {
            type: String,
            enum: ['general_liability', 'product_liability', 'cargo', 'professional_indemnity', 'cyber', 'workers_comp']
        },
        provider: String,
        policyNumber: String,
        coverage: Number,
        currency: String,
        startDate: Date,
        expiryDate: Date,
        documentUrl: String
    }],

    // Capacity and infrastructure
    capacity: {
        productionCapacity: Number,
        capacityUnit: String,
        warehouses: Number,
        employees: Number,
        machineryList: String, // URL to detailed list
        qualityControlProcesses: String
    },

    // Risk assessment
    riskAssessment: {
        overallRisk: {
            type: String,
            enum: ['low', 'medium', 'high', 'critical']
        },
        riskFactors: [{
            category: String,
            description: String,
            severity: String,
            mitigation: String
        }],
        lastAssessmentDate: Date,
        assessedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    },

    // Compliance violations
    violations: [{
        date: Date,
        type: String,
        description: String,
        severity: {
            type: String,
            enum: ['minor', 'major', 'critical']
        },
        status: {
            type: String,
            enum: ['open', 'in_remediation', 'resolved', 'closed']
        },
        remediation: String,
        resolvedDate: Date
    }],

    // Documents
    documents: [{
        name: String,
        type: String,
        url: String,
        uploadDate: Date,
        expiryDate: Date
    }],

    // Alerts and reminders
    alerts: [{
        type: {
            type: String,
            enum: ['certification_expiry', 'insurance_expiry', 'audit_due', 'license_renewal', 'violation']
        },
        message: String,
        severity: String,
        dueDate: Date,
        dismissed: Boolean
    }],

    status: {
        type: String,
        enum: ['verified', 'pending_verification', 'under_review', 'suspended', 'blocked'],
        default: 'pending_verification'
    },

    notes: String
}, {
    timestamps: true
});

// Calculate overall compliance score
complianceSchema.methods.calculateOverallScore = function () {
    const weights = {
        certifications: 0.20,
        esg: 0.20,
        financial: 0.15,
        regulatory: 0.20,
        performance: 0.15,
        ethicalSourcing: 0.10
    };

    let totalScore = 0;

    // Certifications score
    const activeCerts = this.certifications?.filter(c => c.status === 'active').length || 0;
    const certsScore = Math.min((activeCerts / 5) * 100, 100); // Assume 5 certs is max
    totalScore += certsScore * weights.certifications;

    // ESG score
    const esgScore = this.esg?.overall || 0;
    totalScore += esgScore * weights.esg;

    // Financial score (convert rating to number)
    const finScore = this.financial?.creditScore || 50;
    totalScore += finScore * weights.financial;

    // Regulatory compliance (percentage of compliant items)
    const regCompliant = this.regulatory?.countryCompliance?.filter(c => c.compliant).length || 0;
    const regTotal = this.regulatory?.countryCompliance?.length || 1;
    const regScore = (regCompliant / regTotal) * 100;
    totalScore += regScore * weights.regulatory;

    // Performance score
    const perfScore = this.performance?.onTimeDelivery?.score || 50;
    totalScore += perfScore * weights.performance;

    // Ethical sourcing score
    const ethicalScore = this.ethicalSourcing?.conflictMinerals?.compliant ? 100 : 50;
    totalScore += ethicalScore * weights.ethicalSourcing;

    this.overallScore = Math.round(totalScore);
    return this.overallScore;
};

module.exports = mongoose.model('Compliance', complianceSchema);
