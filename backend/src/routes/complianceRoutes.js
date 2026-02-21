const express = require('express');
const router = express.Router();
const complianceController = require('../controllers/complianceController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Dashboard
router.get('/dashboard', complianceController.getComplianceDashboard);

// Certificates
router.post('/certificates', complianceController.createCertificate);
router.get('/certificates', complianceController.getCertificates);
router.put('/certificates/:id', complianceController.updateCertificate);
router.post('/certificates/:id/acknowledge', complianceController.acknowledgeAlert);

// Sanction Screening
router.post('/screening', complianceController.performScreening);
router.get('/screening', complianceController.getScreenings);
router.put('/screening/:id/review', authorize('admin'), complianceController.reviewScreening);

// Document Verification
router.post('/verify-document', complianceController.verifyDocument);
router.get('/verifications', complianceController.getVerifications);

// Checklists
router.get('/checklists', complianceController.getChecklists);

// Audits
router.post('/audits', authorize('admin', 'vendor'), complianceController.createAudit);
router.get('/audits', complianceController.getAudits);

// Auto-compliance
router.post('/auto-enable', complianceController.enableAutoCompliance);

// Admin: Check expiry (scheduled job endpoint)
router.post('/check-expiry', authorize('admin'), complianceController.checkExpiry);

module.exports = router;
