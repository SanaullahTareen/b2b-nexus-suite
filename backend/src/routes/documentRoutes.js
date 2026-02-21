const express = require('express');
const router = express.Router();
const {
    uploadDocument,
    getDocuments,
    getDocumentById,
    downloadDocument,
    uploadNewVersion,
    updateDocument,
    deleteDocument,
    getTemplates,
    generateFromTemplate
} = require('../controllers/documentController');
const { protect } = require('../middleware/authMiddleware');
const { uploadLimiter } = require('../middleware/rateLimitMiddleware');

// Document routes
router.post('/upload', protect, uploadLimiter, uploadDocument);
router.get('/', protect, getDocuments);
router.get('/templates', protect, getTemplates);
router.get('/:id', protect, getDocumentById);
router.get('/:id/download', protect, downloadDocument);
router.post('/:id/version', protect, uploadLimiter, uploadNewVersion);
router.patch('/:id', protect, updateDocument);
router.delete('/:id', protect, deleteDocument);
router.post('/templates/:id/generate', protect, generateFromTemplate);

module.exports = router;
