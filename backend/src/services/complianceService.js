const { Certificate, SanctionScreening, DocumentVerification } = require('../models/Compliance');
const notificationService = require('../utils/notificationService');

class ComplianceService {

    // Check certificate expiry and send alerts
    async checkCertificateExpiry() {
        try {
            const now = new Date();
            const thirtyDaysFromNow = new Date();
            thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

            // Find certificates expiring soon
            const expiringCertificates = await Certificate.find({
                expiryDate: { $lte: thirtyDaysFromNow, $gte: now },
                status: 'valid'
            }).populate('company', 'businessName email');

            for (const cert of expiringCertificates) {
                const daysUntilExpiry = Math.ceil((cert.expiryDate - now) / (1000 * 60 * 60 * 24));

                // Update status if expiring within 30 days
                if (daysUntilExpiry <= 30 && cert.status === 'valid') {
                    cert.status = 'expiring_soon';
                    await cert.save();
                }

                // Send alerts based on reminder days
                if (cert.renewalProcess?.reminderDays?.includes(daysUntilExpiry)) {
                    await this.sendExpiryAlert(cert, daysUntilExpiry);
                }
            }

            // Find expired certificates
            const expiredCertificates = await Certificate.find({
                expiryDate: { $lt: now },
                status: { $ne: 'expired' }
            }).populate('company');

            for (const cert of expiredCertificates) {
                cert.status = 'expired';
                await cert.save();
                await this.sendExpiryAlert(cert, 0);
            }

            return {
                expiringSoon: expiringCertificates.length,
                expired: expiredCertificates.length
            };
        } catch (error) {
            console.error('Certificate expiry check error:', error);
            throw error;
        }
    }

    async sendExpiryAlert(certificate, daysUntilExpiry) {
        const message = daysUntilExpiry === 0
            ? `Certificate "${certificate.name}" has EXPIRED!`
            : `Certificate "${certificate.name}" expires in ${daysUntilExpiry} days`;

        // Find company admins
        const User = require('../models/User');
        const admins = await User.find({
            _id: certificate.company,
            role: { $in: ['admin', 'vendor'] }
        });

        for (const admin of admins) {
            await notificationService.createNotification({
                user: admin._id,
                type: 'compliance_alert',
                title: daysUntilExpiry === 0 ? 'Certificate Expired' : 'Certificate Expiring Soon',
                message,
                priority: daysUntilExpiry <= 7 ? 'high' : 'medium',
                metadata: {
                    certificateId: certificate._id,
                    expiryDate: certificate.expiryDate
                }
            });
        }

        certificate.alerts.push({
            type: daysUntilExpiry === 0 ? 'expired' : 'expiry_warning',
            sentAt: new Date(),
            recipients: admins.map(a => a._id),
            acknowledged: false
        });

        await certificate.save();
    }

    // Perform sanction screening
    async performSanctionScreening(entityId, entityType, screeningType = 'full') {
        try {
            const User = require('../models/User');
            const entity = await User.findById(entityId);
            if (!entity) throw new Error('Entity not found');

            // Simulate sanction screening (would integrate with actual service like Dow Jones, World-Check)
            const matches = await this.checkSanctionLists(entity, screeningType);

            const riskScore = this.calculateRiskScore(matches);
            const status = this.determineScreeningStatus(matches, riskScore);

            const screening = new SanctionScreening({
                entity: entityId,
                entityType,
                screeningType,
                status,
                riskScore,
                matches,
                dataProviders: ['OFAC', 'UN', 'EU Sanctions']
            });

            await screening.save();

            // Send alert if potential match found
            if (status === 'potential_match' || status === 'confirmed_match') {
                await this.sendScreeningAlert(screening, entity);
            }

            return screening;
        } catch (error) {
            console.error('Sanction screening error:', error);
            throw error;
        }
    }

    async checkSanctionLists(entity, screeningType) {
        // Simulated screening logic - would call actual APIs
        const matches = [];

        // Check business name against sanction lists
        const suspiciousKeywords = ['blocked', 'sanctioned', 'prohibited'];
        const entityName = entity.businessName || entity.name || '';

        for (const keyword of suspiciousKeywords) {
            if (entityName.toLowerCase().includes(keyword)) {
                matches.push({
                    listName: 'OFAC SDN List',
                    matchType: 'fuzzy',
                    matchScore: 0.75,
                    entityName: entityName,
                    listingReason: 'Potential sanctions match',
                    jurisdiction: 'US',
                    remarks: 'Requires manual review'
                });
            }
        }

        return matches;
    }

    calculateRiskScore(matches) {
        if (matches.length === 0) return 0;

        const baseScore = matches.length * 20;
        const matchScores = matches.reduce((sum, m) => sum + (m.matchScore * 100), 0);
        const avgMatchScore = matchScores / matches.length;

        return Math.min(100, (baseScore + avgMatchScore) / 2);
    }

    determineScreeningStatus(matches, riskScore) {
        if (matches.length === 0) return 'clear';
        if (riskScore >= 80) return 'confirmed_match';
        if (riskScore >= 50) return 'potential_match';
        return 'under_review';
    }

    async sendScreeningAlert(screening, entity) {
        const User = require('../models/User');
        const admins = await User.find({ role: 'admin' });

        for (const admin of admins) {
            await notificationService.createNotification({
                user: admin._id,
                type: 'compliance_alert',
                title: 'Sanction Screening Alert',
                message: `Potential sanctions match found for ${entity.businessName || entity.name}`,
                priority: 'critical',
                metadata: {
                    screeningId: screening._id,
                    riskScore: screening.riskScore,
                    matchCount: screening.matches.length
                }
            });
        }
    }

    // Verify document authenticity
    async verifyDocument(documentData, verificationMethod = 'ocr') {
        try {
            const verification = new DocumentVerification({
                document: documentData,
                verificationMethod,
                status: 'pending'
            });

            // Simulate verification process
            const results = await this.performVerification(documentData, verificationMethod);

            verification.verificationResults = results;
            verification.status = results.authentic && !results.tampered && !results.expired
                ? 'verified'
                : results.tampered
                    ? 'suspicious'
                    : 'requires_review';

            verification.verifiedAt = new Date();
            verification.verifiedBy = { system: true };

            await verification.save();
            return verification;
        } catch (error) {
            console.error('Document verification error:', error);
            throw error;
        }
    }

    async performVerification(documentData, method) {
        // Simulated verification - would integrate with actual services
        const results = {
            authentic: true,
            tampered: false,
            expired: false,
            issuerVerified: true,
            confidence: 0.95,
            dataExtracted: {
                documentNumber: 'DOC-123456',
                issueDate: new Date(),
                expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
            }
        };

        // Check if document is expired
        if (results.dataExtracted.expiryDate < new Date()) {
            results.expired = true;
            results.authentic = false;
        }

        return results;
    }

    // Auto-enable compliance monitoring for entity
    async enableAutoCompliance(companyId) {
        try {
            // Set up automatic certificate monitoring
            const certificates = await Certificate.find({ company: companyId });

            for (const cert of certificates) {
                if (!cert.renewalProcess) {
                    cert.renewalProcess = {
                        startDays: 60,
                        reminderDays: [30, 14, 7, 3, 1],
                        renewalStatus: 'not_started'
                    };
                    await cert.save();
                }
            }

            // Set up automatic sanction screening
            const screening = await SanctionScreening.findOne({ entity: companyId });
            if (screening) {
                screening.autoScreening = {
                    enabled: true,
                    frequency: 'monthly',
                    lastScreened: new Date(),
                    nextScheduled: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                };
                await screening.save();
            }

            return { success: true, message: 'Auto-compliance enabled' };
        } catch (error) {
            console.error('Enable auto-compliance error:', error);
            throw error;
        }
    }

    // Get compliance dashboard data
    async getComplianceDashboard(companyId) {
        try {
            // Certificate status
            const certificates = await Certificate.find({ company: companyId });
            const certStats = {
                total: certificates.length,
                valid: certificates.filter(c => c.status === 'valid').length,
                expiringSoon: certificates.filter(c => c.status === 'expiring_soon').length,
                expired: certificates.filter(c => c.status === 'expired').length
            };

            // Sanction screening status
            const latestScreening = await SanctionScreening.findOne({ entity: companyId })
                .sort({ screeningDate: -1 });

            // Document verification status
            const documentStats = await DocumentVerification.aggregate([
                { $match: { 'document.uploadedBy': companyId } },
                {
                    $group: {
                        _id: '$status',
                        count: { $sum: 1 }
                    }
                }
            ]);

            return {
                certificates: certStats,
                screening: latestScreening,
                documents: documentStats,
                overallCompliance: this.calculateOverallCompliance(certStats, latestScreening)
            };
        } catch (error) {
            console.error('Get compliance dashboard error:', error);
            throw error;
        }
    }

    calculateOverallCompliance(certStats, screening) {
        let score = 100;

        // Deduct for expired certificates
        if (certStats.expired > 0) score -= certStats.expired * 20;

        // Deduct for expiring certificates
        if (certStats.expiringSoon > 0) score -= certStats.expiringSoon * 5;

        // Deduct for sanction screening issues
        if (screening && screening.status !== 'clear') {
            score -= screening.riskScore * 0.5;
        }

        return Math.max(0, Math.min(100, score));
    }
}

module.exports = new ComplianceService();
