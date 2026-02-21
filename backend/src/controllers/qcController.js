const { QCChecklistTemplate, QCInspection, DefectTrend, QCPerformance } = require('../models/QualityControl');
const Order = require('../models/Order');
const Product = require('../models/Product');

// Create QC Checklist Template
exports.createTemplate = async (req, res) => {
    try {
        const template = new QCChecklistTemplate({
            ...req.body,
            createdBy: req.user.id
        });

        await template.save();

        res.status(201).json({
            success: true,
            message: 'QC template created successfully',
            data: template
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to create template',
            error: error.message
        });
    }
};

// Get all templates
exports.getTemplates = async (req, res) => {
    try {
        const { category, active } = req.query;
        const query = {};

        if (category) query.category = category;
        if (active !== undefined) query.active = active === 'true';

        const templates = await QCChecklistTemplate.find(query)
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: templates.length,
            data: templates
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch templates',
            error: error.message
        });
    }
};

// Create QC Inspection
exports.createInspection = async (req, res) => {
    try {
        const { orderId, productId, templateId, batchNumber, quantity, sampleSize } = req.body;

        // Generate inspection number
        const count = await QCInspection.countDocuments();
        const inspectionNumber = `QC-${Date.now()}-${(count + 1).toString().padStart(5, '0')}`;

        // Get template if provided
        let checkpoints = [];
        if (templateId) {
            const template = await QCChecklistTemplate.findById(templateId);
            if (template) {
                checkpoints = template.checkpoints.map(cp => ({
                    checkpointId: cp.id,
                    label: cp.label,
                    type: cp.type,
                    status: 'pending',
                    specification: cp.specification
                }));
            }
        }

        const inspection = new QCInspection({
            inspectionNumber,
            order: orderId,
            product: productId,
            template: templateId,
            batchNumber,
            quantity,
            sampleSize: sampleSize || Math.min(quantity, 100),
            inspector: req.user.id,
            checkpoints,
            startTime: new Date()
        });

        await inspection.save();

        res.status(201).json({
            success: true,
            message: 'QC inspection created',
            data: inspection
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to create inspection',
            error: error.message
        });
    }
};

// Get all inspections
exports.getInspections = async (req, res) => {
    try {
        const { status, priority, orderId, productId, inspector, startDate, endDate } = req.query;

        const query = {};
        if (status) query.status = status;
        if (priority) query.priority = priority;
        if (orderId) query.order = orderId;
        if (productId) query.product = productId;
        if (inspector) query.inspector = inspector;

        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }

        const inspections = await QCInspection.find(query)
            .populate('order', 'orderNumber')
            .populate('product', 'name sku')
            .populate('inspector', 'name email')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: inspections.length,
            data: inspections
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch inspections',
            error: error.message
        });
    }
};

// Get inspection by ID
exports.getInspectionById = async (req, res) => {
    try {
        const inspection = await QCInspection.findById(req.params.id)
            .populate('order')
            .populate('product')
            .populate('inspector', 'name email')
            .populate('comments.user', 'name email')
            .populate('correctiveActions.assignedTo', 'name email')
            .populate('approvals.user', 'name email');

        if (!inspection) {
            return res.status(404).json({
                success: false,
                message: 'Inspection not found'
            });
        }

        res.json({
            success: true,
            data: inspection
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch inspection',
            error: error.message
        });
    }
};

// Update checkpoint
exports.updateCheckpoint = async (req, res) => {
    try {
        const { inspectionId, checkpointId } = req.params;
        const { status, value, notes, evidence } = req.body;

        const inspection = await QCInspection.findById(inspectionId);
        if (!inspection) {
            return res.status(404).json({
                success: false,
                message: 'Inspection not found'
            });
        }

        const checkpoint = inspection.checkpoints.find(cp => cp.checkpointId === checkpointId);
        if (!checkpoint) {
            return res.status(404).json({
                success: false,
                message: 'Checkpoint not found'
            });
        }

        checkpoint.status = status;
        checkpoint.value = value;
        checkpoint.notes = notes;
        checkpoint.timestamp = new Date();

        // Check if value is within specification
        if (checkpoint.specification && value !== undefined) {
            const spec = checkpoint.specification;
            if (spec.min !== undefined && spec.max !== undefined) {
                checkpoint.withinSpec = value >= spec.min && value <= spec.max;
                checkpoint.deviation = value - ((spec.min + spec.max) / 2);
            }
        }

        // Add evidence
        if (evidence && evidence.length > 0) {
            if (!checkpoint.evidence) checkpoint.evidence = [];
            checkpoint.evidence.push(...evidence.map(e => ({
                ...e,
                uploadedAt: new Date()
            })));
        }

        // Update inspection status
        if (inspection.status === 'pending') {
            inspection.status = 'in_progress';
        }

        await inspection.save();

        res.json({
            success: true,
            message: 'Checkpoint updated',
            data: inspection
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to update checkpoint',
            error: error.message
        });
    }
};

// Add defect
exports.addDefect = async (req, res) => {
    try {
        const { inspectionId } = req.params;
        const defectData = req.body;

        const inspection = await QCInspection.findById(inspectionId);
        if (!inspection) {
            return res.status(404).json({
                success: false,
                message: 'Inspection not found'
            });
        }

        inspection.defectsFound.push(defectData);
        await inspection.save();

        res.json({
            success: true,
            message: 'Defect added',
            data: inspection
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to add defect',
            error: error.message
        });
    }
};

// Complete inspection
exports.completeInspection = async (req, res) => {
    try {
        const { inspectionId } = req.params;
        const { overallResult, comments } = req.body;

        const inspection = await QCInspection.findById(inspectionId);
        if (!inspection) {
            return res.status(404).json({
                success: false,
                message: 'Inspection not found'
            });
        }

        inspection.status = overallResult === 'pass' ? 'passed' : 'failed';
        inspection.overallResult = overallResult;
        inspection.endTime = new Date();

        if (comments) {
            inspection.comments.push({
                user: req.user.id,
                text: comments,
                timestamp: new Date()
            });
        }

        await inspection.save();

        // Update defect trends
        await updateDefectTrends(inspection);

        res.json({
            success: true,
            message: 'Inspection completed',
            data: inspection
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to complete inspection',
            error: error.message
        });
    }
};

// Get defect trends
exports.getDefectTrends = async (req, res) => {
    try {
        const { productId, supplierId, startDate, endDate } = req.query;

        const query = {};
        if (productId) query.product = productId;
        if (supplierId) query.supplier = supplierId;

        if (startDate || endDate) {
            query['period.start'] = {};
            if (startDate) query['period.start'].$gte = new Date(startDate);
            if (endDate) query['period.start'].$lte = new Date(endDate);
        }

        const trends = await DefectTrend.find(query)
            .populate('product', 'name sku')
            .populate('supplier', 'businessName')
            .sort({ 'period.start': -1 });

        res.json({
            success: true,
            count: trends.length,
            data: trends
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch defect trends',
            error: error.message
        });
    }
};

// Generate defect heatmap
exports.getDefectHeatmap = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const matchStage = {
            createdAt: {
                $gte: startDate ? new Date(startDate) : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
                $lte: endDate ? new Date(endDate) : new Date()
            }
        };

        const heatmap = await QCInspection.aggregate([
            { $match: matchStage },
            { $unwind: '$defectsFound' },
            {
                $group: {
                    _id: {
                        product: '$product',
                        category: '$defectsFound.category',
                        type: '$defectsFound.type'
                    },
                    count: { $sum: 1 },
                    totalQuantity: { $sum: '$defectsFound.quantity' }
                }
            },
            {
                $lookup: {
                    from: 'products',
                    localField: '_id.product',
                    foreignField: '_id',
                    as: 'productInfo'
                }
            },
            {
                $project: {
                    product: { $arrayElemAt: ['$productInfo.name', 0] },
                    sku: { $arrayElemAt: ['$productInfo.sku', 0] },
                    category: '$_id.category',
                    type: '$_id.type',
                    occurrences: '$count',
                    totalQuantity: 1
                }
            },
            { $sort: { occurrences: -1 } }
        ]);

        res.json({
            success: true,
            data: heatmap
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to generate heatmap',
            error: error.message
        });
    }
};

// Get QC statistics
exports.getQCStats = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const matchStage = {
            createdAt: {
                $gte: startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
                $lte: endDate ? new Date(endDate) : new Date()
            }
        };

        const stats = await QCInspection.aggregate([
            { $match: matchStage },
            {
                $facet: {
                    overall: [
                        {
                            $group: {
                                _id: null,
                                total: { $sum: 1 },
                                passed: { $sum: { $cond: [{ $eq: ['$status', 'passed'] }, 1, 0] } },
                                failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } },
                                pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
                                totalDefects: { $sum: { $size: '$defectsFound' } }
                            }
                        }
                    ],
                    byStatus: [
                        { $group: { _id: '$status', count: { $sum: 1 } } }
                    ],
                    byPriority: [
                        { $group: { _id: '$priority', count: { $sum: 1 } } }
                    ],
                    defectsByType: [
                        { $unwind: '$defectsFound' },
                        { $group: { _id: '$defectsFound.type', count: { $sum: 1 } } }
                    ]
                }
            }
        ]);

        const overall = stats[0].overall[0] || {};
        const passRate = overall.total > 0 ? (overall.passed / overall.total * 100).toFixed(2) : 0;

        res.json({
            success: true,
            data: {
                summary: {
                    ...overall,
                    passRate: parseFloat(passRate)
                },
                byStatus: stats[0].byStatus,
                byPriority: stats[0].byPriority,
                defectsByType: stats[0].defectsByType
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch statistics',
            error: error.message
        });
    }
};

// Helper function to update defect trends
async function updateDefectTrends(inspection) {
    try {
        const order = await Order.findById(inspection.order).populate('supplier');
        if (!order) return;

        const periodStart = new Date();
        periodStart.setDate(1); // First day of month
        const periodEnd = new Date(periodStart);
        periodEnd.setMonth(periodEnd.getMonth() + 1);

        const inspectionsInPeriod = await QCInspection.find({
            product: inspection.product,
            createdAt: { $gte: periodStart, $lt: periodEnd }
        });

        const totalDefects = inspectionsInPeriod.reduce((sum, insp) => sum + insp.defectsFound.length, 0);
        const defectRate = (totalDefects / inspectionsInPeriod.length) * 100;

        // Calculate trend (comparing to previous month)
        const prevPeriodStart = new Date(periodStart);
        prevPeriodStart.setMonth(prevPeriodStart.getMonth() - 1);

        const prevInspections = await QCInspection.find({
            product: inspection.product,
            createdAt: { $gte: prevPeriodStart, $lt: periodStart }
        });

        const prevDefectRate = prevInspections.length > 0
            ? (prevInspections.reduce((sum, insp) => sum + insp.defectsFound.length, 0) / prevInspections.length) * 100
            : 0;

        let trend = 'stable';
        if (defectRate < prevDefectRate * 0.9) trend = 'improving';
        if (defectRate > prevDefectRate * 1.1) trend = 'degrading';

        // Update or create trend document
        await DefectTrend.findOneAndUpdate(
            {
                product: inspection.product,
                'period.start': periodStart
            },
            {
                product: inspection.product,
                supplier: order.supplier._id,
                period: { start: periodStart, end: periodEnd },
                totalInspections: inspectionsInPeriod.length,
                defectsFound: totalDefects,
                defectRate,
                trend
            },
            { upsert: true, new: true }
        );
    } catch (error) {
        console.error('Error updating defect trends:', error);
    }
}
