const {
    Certificate,
    SanctionScreening,
    ComplianceChecklist,
    ComplianceAudit,
    DocumentVerification
} = require('../models/Compliance');
const complianceService = require('../services/complianceService');

// Certificate Management
exports.createCertificate = async (req, res) => {
    try {
        const certificate = new Certificate({
            ...req.body,
            company: req.user.id
        });

        await certificate.save();

        res.status(201).json({
            success: true,
            message: 'Certificate added successfully',
            data: certificate
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to add certificate',
            error: error.message
        });
    }
};

exports.getCertificates = async (req, res) => {
    try {
        const { status, certificateType } = req.query;
        const query = { company: req.user.id };

        if (status) query.status = status;
        if (certificateType) query.certificateType = certificateType;

        const certificates = await Certificate.find(query).sort({ expiryDate: 1 });

        res.json({
            success: true,
            count: certificates.length,
            data: certificates
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch certificates',
            error: error.message
        });
    }
};

exports.updateCertificate = async (req, res) => {
    try {
        const certificate = await Certificate.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!certificate) {
            return res.status(404).json({
                success: false,
                message: 'Certificate not found'
            });
        }

        res.json({
            success: true,
            message: 'Certificate updated',
            data: certificate
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to update certificate',
            error: error.message
        });
    }
};

exports.acknowledgeAlert = async (req, res) => {
    try {
        const certificate = await Certificate.findById(req.params.id);
        if (!certificate) {
            return res.status(404).json({
                success: false,
                message: 'Certificate not found'
            });
        }

        certificate.alerts.forEach(alert => {
            if (!alert.acknowledged) {
                alert.acknowledged = true;
            }
        });

        await certificate.save();

        res.json({
            success: true,
            message: 'Alerts acknowledged'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to acknowledge alert',
            error: error.message
        });
    }
};

// Sanction Screening
exports.performScreening = async (req, res) => {
    try {
        const { entityId, entityType, screeningType } = req.body;

        const screening = await complianceService.performSanctionScreening(
            entityId || req.user.id,
            entityType || 'company',
            screeningType || 'full'
        );

        res.status(201).json({
            success: true,
            message: 'Screening completed',
            data: screening
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Screening failed',
            error: error.message
        });
    }
};

exports.getScreenings = async (req, res) => {
    try {
        const { status, entityType } = req.query;
        const query = { entity: req.user.id };

        if (status) query.status = status;
        if (entityType) query.entityType = entityType;

        const screenings = await SanctionScreening.find(query)
            .sort({ screeningDate: -1 })
            .limit(50);

        res.json({
            success: true,
            count: screenings.length,
            data: screenings
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch screenings',
            error: error.message
        });
    }
};

exports.reviewScreening = async (req, res) => {
    try {
        const { decision, notes, actionTaken } = req.body;

        const screening = await SanctionScreening.findById(req.params.id);
        if (!screening) {
            return res.status(404).json({
                success: false,
                message: 'Screening not found'
            });
        }

        screening.review = {
            reviewer: req.user.id,
            reviewedAt: new Date(),
            decision,
            notes,
            actionTaken
        };

        if (decision === 'approved') {
            screening.status = 'false_positive';
        }

        await screening.save();

        res.json({
            success: true,
            message: 'Screening reviewed',
            data: screening
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to review screening',
            error: error.message
        });
    }
};

// Document Verification
exports.verifyDocument = async (req, res) => {
    try {
        const { documentType, name, url, verificationMethod } = req.body;

        const documentData = {
            type: documentType,
            name,
            url,
            uploadedBy: req.user.id,
            uploadedAt: new Date()
        };

        const verification = await complianceService.verifyDocument(
            documentData,
            verificationMethod || 'ocr'
        );

        res.status(201).json({
            success: true,
            message: 'Document verification initiated',
            data: verification
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Verification failed',
            error: error.message
        });
    }
};

exports.getVerifications = async (req, res) => {
    try {
        const { status } = req.query;
        const query = { 'document.uploadedBy': req.user.id };

        if (status) query.status = status;

        const verifications = await DocumentVerification.find(query)
            .sort({ createdAt: -1 })
            .limit(100);

        res.json({
            success: true,
            count: verifications.length,
            data: verifications
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch verifications',
            error: error.message
        });
    }
};

// Compliance Checklists
exports.getChecklists = async (req, res) => {
    try {
        const { category, applicableTo } = req.query;
        const query = { active: true };

        if (category) query.category = category;
        if (applicableTo) query.applicableTo = { $in: [applicableTo, 'all'] };

        const checklists = await ComplianceChecklist.find(query);

        res.json({
            success: true,
            count: checklists.length,
            data: checklists
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch checklists',
            error: error.message
        });
    }
};

// Compliance Audits
exports.createAudit = async (req, res) => {
    try {
        const audit = new ComplianceAudit({
            ...req.body,
            company: req.user.id,
            auditor: req.user.id
        });

        await audit.save();

        res.status(201).json({
            success: true,
            message: 'Audit created',
            data: audit
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to create audit',
            error: error.message
        });
    }
};

exports.getAudits = async (req, res) => {
    try {
        const { status, auditType } = req.query;
        const query = { company: req.user.id };

        if (status) query.status = status;
        if (auditType) query.auditType = auditType;

        const audits = await ComplianceAudit.find(query)
            .populate('auditor', 'name email')
            .populate('checklist', 'name category')
            .sort({ scheduledDate: -1 });

        res.json({
            success: true,
            count: audits.length,
            data: audits
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch audits',
            error: error.message
        });
    }
};

// Compliance Dashboard
exports.getComplianceDashboard = async (req, res) => {
    try {
        const dashboard = await complianceService.getComplianceDashboard(req.user.id);

        res.json({
            success: true,
            data: dashboard
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch dashboard',
            error: error.message
        });
    }
};

// Enable auto-compliance
exports.enableAutoCompliance = async (req, res) => {
    try {
        const result = await complianceService.enableAutoCompliance(req.user.id);

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to enable auto-compliance',
            error: error.message
        });
    }
};

// Check expiry (admin only - scheduled job)
exports.checkExpiry = async (req, res) => {
    try {
        const result = await complianceService.checkCertificateExpiry();

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Expiry check failed',
            error: error.message
        });
    }
};
