const Document = require('../models/Document');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');

// Configure multer for document uploads
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        const uploadDir = path.join(__dirname, '../../uploads/documents');
        try {
            await fs.mkdir(uploadDir, { recursive: true });
            cb(null, uploadDir);
        } catch (error) {
            cb(error, null);
        }
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + crypto.randomBytes(6).toString('hex');
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = /pdf|doc|docx|xls|xlsx|txt|csv|png|jpg|jpeg|zip/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (extname && mimetype) {
            return cb(null, true);
        }
        cb(new Error('Invalid file type. Allowed: PDF, DOC, DOCX, XLS, XLSX, TXT, CSV, PNG, JPG, ZIP'));
    }
});

/**
 * @desc    Upload document
 * @route   POST /api/documents/upload
 * @access  Private
 */
exports.uploadDocument = [
    upload.single('document'),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({ error: 'No file uploaded' });
            }

            const { title, description, category, relatedTo, relatedId, tags, accessControl } = req.body;

            const document = await Document.create({
                title: title || req.file.originalname,
                description,
                fileName: req.file.filename,
                originalName: req.file.originalname,
                filePath: req.file.path,
                fileSize: req.file.size,
                mimeType: req.file.mimetype,
                category: category || 'general',
                uploadedBy: req.user._id,
                relatedTo,
                relatedId,
                tags: tags ? JSON.parse(tags) : [],
                accessControl: accessControl ? JSON.parse(accessControl) : { public: false, allowedRoles: [], allowedUsers: [] },
                version: 1,
                versions: [{
                    version: 1,
                    fileName: req.file.filename,
                    filePath: req.file.path,
                    fileSize: req.file.size,
                    uploadedBy: req.user._id,
                    uploadedAt: new Date(),
                    changeDescription: 'Initial upload'
                }]
            });

            res.status(201).json({
                success: true,
                document: {
                    id: document._id,
                    title: document.title,
                    fileName: document.fileName,
                    originalName: document.originalName,
                    fileSize: document.fileSize,
                    mimeType: document.mimeType,
                    category: document.category,
                    version: document.version,
                    uploadedAt: document.createdAt
                }
            });
        } catch (error) {
            console.error('Upload document error:', error);
            res.status(500).json({ error: 'Failed to upload document' });
        }
    }
];

/**
 * @desc    Get documents with filters
 * @route   GET /api/documents
 * @access  Private
 */
exports.getDocuments = async (req, res) => {
    try {
        const { category, relatedTo, relatedId, search, page = 1, limit = 20 } = req.query;

        const filter = {};

        // Access control: show only documents user has access to
        filter.$or = [
            { uploadedBy: req.user._id },
            { 'accessControl.public': true },
            { 'accessControl.allowedRoles': req.user.role },
            { 'accessControl.allowedUsers': req.user._id }
        ];

        if (category) filter.category = category;
        if (relatedTo) filter.relatedTo = relatedTo;
        if (relatedId) filter.relatedId = relatedId;
        if (search) {
            filter.$and = filter.$and || [];
            filter.$and.push({
                $or: [
                    { title: { $regex: search, $options: 'i' } },
                    { description: { $regex: search, $options: 'i' } },
                    { tags: { $in: [new RegExp(search, 'i')] } }
                ]
            });
        }

        const documents = await Document.find(filter)
            .populate('uploadedBy', 'name email')
            .select('-filePath -versions')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Document.countDocuments(filter);

        res.json({
            documents,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Get documents error:', error);
        res.status(500).json({ error: 'Failed to fetch documents' });
    }
};

/**
 * @desc    Get document by ID
 * @route   GET /api/documents/:id
 * @access  Private
 */
exports.getDocumentById = async (req, res) => {
    try {
        const document = await Document.findById(req.params.id)
            .populate('uploadedBy', 'name email')
            .populate('versions.uploadedBy', 'name email');

        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        // Check access
        const hasAccess = document.uploadedBy._id.toString() === req.user._id.toString() ||
            document.accessControl.public ||
            document.accessControl.allowedRoles.includes(req.user.role) ||
            document.accessControl.allowedUsers.some(u => u.toString() === req.user._id.toString());

        if (!hasAccess) {
            return res.status(403).json({ error: 'Access denied' });
        }

        res.json(document);
    } catch (error) {
        console.error('Get document error:', error);
        res.status(500).json({ error: 'Failed to fetch document' });
    }
};

/**
 * @desc    Download document
 * @route   GET /api/documents/:id/download
 * @access  Private
 */
exports.downloadDocument = async (req, res) => {
    try {
        const { version } = req.query;
        const document = await Document.findById(req.params.id);

        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        // Check access
        const hasAccess = document.uploadedBy.toString() === req.user._id.toString() ||
            document.accessControl.public ||
            document.accessControl.allowedRoles.includes(req.user.role) ||
            document.accessControl.allowedUsers.some(u => u.toString() === req.user._id.toString());

        if (!hasAccess) {
            return res.status(403).json({ error: 'Access denied' });
        }

        let filePath, fileName;

        if (version) {
            const versionDoc = document.versions.find(v => v.version === parseInt(version));
            if (!versionDoc) {
                return res.status(404).json({ error: 'Version not found' });
            }
            filePath = versionDoc.filePath;
            fileName = versionDoc.fileName;
        } else {
            filePath = document.filePath;
            fileName = document.fileName;
        }

        // Check if file exists
        try {
            await fs.access(filePath);
        } catch {
            return res.status(404).json({ error: 'File not found on server' });
        }

        // Track download
        document.downloadCount += 1;
        document.lastDownloadedAt = new Date();
        await document.save();

        res.download(filePath, document.originalName);
    } catch (error) {
        console.error('Download document error:', error);
        res.status(500).json({ error: 'Failed to download document' });
    }
};

/**
 * @desc    Upload new version of document
 * @route   POST /api/documents/:id/version
 * @access  Private
 */
exports.uploadNewVersion = [
    upload.single('document'),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({ error: 'No file uploaded' });
            }

            const { changeDescription } = req.body;
            const document = await Document.findById(req.params.id);

            if (!document) {
                return res.status(404).json({ error: 'Document not found' });
            }

            // Only owner can upload new version
            if (document.uploadedBy.toString() !== req.user._id.toString()) {
                return res.status(403).json({ error: 'Only document owner can upload new versions' });
            }

            const newVersion = document.version + 1;

            document.versions.push({
                version: newVersion,
                fileName: req.file.filename,
                filePath: req.file.path,
                fileSize: req.file.size,
                uploadedBy: req.user._id,
                uploadedAt: new Date(),
                changeDescription: changeDescription || `Version ${newVersion}`
            });

            document.version = newVersion;
            document.fileName = req.file.filename;
            document.filePath = req.file.path;
            document.fileSize = req.file.size;
            document.mimeType = req.file.mimetype;

            await document.save();

            res.json({
                success: true,
                version: newVersion,
                document: {
                    id: document._id,
                    title: document.title,
                    version: document.version,
                    fileSize: document.fileSize
                }
            });
        } catch (error) {
            console.error('Upload version error:', error);
            res.status(500).json({ error: 'Failed to upload new version' });
        }
    }
];

/**
 * @desc    Update document metadata
 * @route   PATCH /api/documents/:id
 * @access  Private
 */
exports.updateDocument = async (req, res) => {
    try {
        const { title, description, tags, category, accessControl } = req.body;
        const document = await Document.findById(req.params.id);

        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        // Only owner can update
        if (document.uploadedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ error: 'Only document owner can update metadata' });
        }

        if (title) document.title = title;
        if (description) document.description = description;
        if (tags) document.tags = tags;
        if (category) document.category = category;
        if (accessControl) document.accessControl = accessControl;

        await document.save();

        res.json({
            success: true,
            document
        });
    } catch (error) {
        console.error('Update document error:', error);
        res.status(500).json({ error: 'Failed to update document' });
    }
};

/**
 * @desc    Delete document
 * @route   DELETE /api/documents/:id
 * @access  Private
 */
exports.deleteDocument = async (req, res) => {
    try {
        const document = await Document.findById(req.params.id);

        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        // Only owner or admin can delete
        if (document.uploadedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        // Delete all version files
        for (const version of document.versions) {
            try {
                await fs.unlink(version.filePath);
            } catch (err) {
                console.error(`Failed to delete file: ${version.filePath}`, err);
            }
        }

        await document.deleteOne();

        res.json({
            success: true,
            message: 'Document deleted successfully'
        });
    } catch (error) {
        console.error('Delete document error:', error);
        res.status(500).json({ error: 'Failed to delete document' });
    }
};

/**
 * @desc    Get document templates
 * @route   GET /api/documents/templates
 * @access  Private
 */
exports.getTemplates = async (req, res) => {
    try {
        const templates = await Document.find({ category: 'template' })
            .populate('uploadedBy', 'name')
            .select('-filePath -versions')
            .sort({ title: 1 });

        res.json(templates);
    } catch (error) {
        console.error('Get templates error:', error);
        res.status(500).json({ error: 'Failed to fetch templates' });
    }
};

/**
 * @desc    Generate document from template
 * @route   POST /api/documents/templates/:id/generate
 * @access  Private
 */
exports.generateFromTemplate = async (req, res) => {
    try {
        const template = await Document.findById(req.params.id);

        if (!template || template.category !== 'template') {
            return res.status(404).json({ error: 'Template not found' });
        }

        const { title, data } = req.body;

        // In a real implementation, you would:
        // 1. Read the template file
        // 2. Replace placeholders with data
        // 3. Generate new document
        // For now, we'll just copy the template

        const newDocument = await Document.create({
            title: title || `${template.title} - ${new Date().toISOString().split('T')[0]}`,
            description: `Generated from template: ${template.title}`,
            fileName: `generated-${Date.now()}${path.extname(template.fileName)}`,
            originalName: title || template.originalName,
            filePath: template.filePath, // In real app, this would be the generated file
            fileSize: template.fileSize,
            mimeType: template.mimeType,
            category: 'generated',
            uploadedBy: req.user._id,
            relatedTo: 'template',
            relatedId: template._id,
            version: 1
        });

        res.json({
            success: true,
            document: newDocument
        });
    } catch (error) {
        console.error('Generate from template error:', error);
        res.status(500).json({ error: 'Failed to generate document from template' });
    }
};
