const { Anomaly, DetectionHistory, MLModelConfig } = require('../models/Anomaly');
const anomalyDetectionService = require('../services/anomalyDetectionService');

// Get all anomalies
exports.getAnomalies = async (req, res) => {
    try {
        const { type, severity, status, entityType, startDate, endDate, limit } = req.query;

        const anomalies = await anomalyDetectionService.getAnomalies({
            type,
            severity,
            status,
            entityType,
            startDate,
            endDate,
            limit: parseInt(limit) || 100
        });

        res.json({
            success: true,
            count: anomalies.length,
            data: anomalies
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch anomalies',
            error: error.message
        });
    }
};

// Get anomaly by ID
exports.getAnomalyById = async (req, res) => {
    try {
        const anomaly = await Anomaly.findById(req.params.id)
            .populate('investigation.assignedTo', 'name email')
            .populate('investigation.notes.user', 'name email')
            .populate('relatedAnomalies');

        if (!anomaly) {
            return res.status(404).json({
                success: false,
                message: 'Anomaly not found'
            });
        }

        res.json({
            success: true,
            data: anomaly
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch anomaly',
            error: error.message
        });
    }
};

// Run price spike detection
exports.detectPriceSpike = async (req, res) => {
    try {
        const { productId, currentPrice } = req.body;

        const anomaly = await anomalyDetectionService.detectPriceSpike(productId, currentPrice);

        if (anomaly) {
            res.json({
                success: true,
                message: 'Price spike detected',
                data: anomaly
            });
        } else {
            res.json({
                success: true,
                message: 'No anomaly detected',
                data: null
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Price spike detection failed',
            error: error.message
        });
    }
};

// Run fraud detection
exports.detectFraud = async (req, res) => {
    try {
        const { orderId } = req.body;

        const anomaly = await anomalyDetectionService.detectFraud(orderId);

        if (anomaly) {
            res.json({
                success: true,
                message: 'Potential fraud detected',
                data: anomaly
            });
        } else {
            res.json({
                success: true,
                message: 'No fraud indicators found',
                data: null
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Fraud detection failed',
            error: error.message
        });
    }
};

// Run delivery risk prediction
exports.predictDeliveryRisk = async (req, res) => {
    try {
        const { orderId } = req.body;

        const anomaly = await anomalyDetectionService.predictDeliveryRisk(orderId);

        if (anomaly) {
            res.json({
                success: true,
                message: 'Delivery risk detected',
                data: anomaly
            });
        } else {
            res.json({
                success: true,
                message: 'Low delivery risk',
                data: null
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Delivery risk prediction failed',
            error: error.message
        });
    }
};

// Update anomaly status
exports.updateAnomalyStatus = async (req, res) => {
    try {
        const { status, rootCause, resolution } = req.body;

        const anomaly = await Anomaly.findById(req.params.id);
        if (!anomaly) {
            return res.status(404).json({
                success: false,
                message: 'Anomaly not found'
            });
        }

        anomaly.status = status;
        if (rootCause) anomaly.rootCause = rootCause;

        if (status === 'resolved' && resolution) {
            anomaly.investigation.resolution = resolution;
            anomaly.investigation.resolvedAt = new Date();
        }

        await anomaly.save();

        res.json({
            success: true,
            message: 'Anomaly status updated',
            data: anomaly
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to update anomaly',
            error: error.message
        });
    }
};

// Assign anomaly investigation
exports.assignInvestigation = async (req, res) => {
    try {
        const { userId } = req.body;

        const anomaly = await Anomaly.findById(req.params.id);
        if (!anomaly) {
            return res.status(404).json({
                success: false,
                message: 'Anomaly not found'
            });
        }

        anomaly.investigation.assignedTo = userId;
        anomaly.investigation.startedAt = new Date();
        anomaly.status = 'investigating';

        await anomaly.save();

        res.json({
            success: true,
            message: 'Investigation assigned',
            data: anomaly
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to assign investigation',
            error: error.message
        });
    }
};

// Add investigation note
exports.addInvestigationNote = async (req, res) => {
    try {
        const { note } = req.body;

        const anomaly = await Anomaly.findById(req.params.id);
        if (!anomaly) {
            return res.status(404).json({
                success: false,
                message: 'Anomaly not found'
            });
        }

        anomaly.investigation.notes.push({
            user: req.user.id,
            note,
            timestamp: new Date()
        });

        await anomaly.save();

        res.json({
            success: true,
            message: 'Note added',
            data: anomaly
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to add note',
            error: error.message
        });
    }
};

// Get anomaly statistics
exports.getAnomalyStats = async (req, res) => {
    try {
        const { days } = req.query;
        const stats = await anomalyDetectionService.getAnomalyStats(parseInt(days) || 30);

        // Get overall counts
        const totalCount = await Anomaly.countDocuments();
        const criticalCount = await Anomaly.countDocuments({ severity: 'critical', status: { $ne: 'resolved' } });
        const unresolvedCount = await Anomaly.countDocuments({ status: { $in: ['detected', 'investigating'] } });

        res.json({
            success: true,
            data: {
                total: totalCount,
                critical: criticalCount,
                unresolved: unresolvedCount,
                byType: stats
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

// Get detection history
exports.getDetectionHistory = async (req, res) => {
    try {
        const { anomalyType, startDate, endDate, limit } = req.query;

        const query = {};
        if (anomalyType) query.anomalyType = anomalyType;
        if (startDate || endDate) {
            query.detectionTime = {};
            if (startDate) query.detectionTime.$gte = new Date(startDate);
            if (endDate) query.detectionTime.$lte = new Date(endDate);
        }

        const history = await DetectionHistory.find(query)
            .sort({ detectionTime: -1 })
            .limit(parseInt(limit) || 100);

        res.json({
            success: true,
            count: history.length,
            data: history
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch detection history',
            error: error.message
        });
    }
};

// Get ML model configurations
exports.getMLModels = async (req, res) => {
    try {
        const models = await MLModelConfig.find().populate('deployedBy', 'name email');

        res.json({
            success: true,
            count: models.length,
            data: models
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch ML models',
            error: error.message
        });
    }
};

// Create or update ML model configuration
exports.upsertMLModel = async (req, res) => {
    try {
        const { modelName, modelType, version, parameters, performance } = req.body;

        let model = await MLModelConfig.findOne({ modelName });

        if (model) {
            // Update existing
            model.version = version;
            model.parameters = parameters;
            model.performance = performance;
            model.deployedAt = new Date();
            model.deployedBy = req.user.id;
        } else {
            // Create new
            model = new MLModelConfig({
                modelName,
                modelType,
                version,
                parameters,
                performance,
                deployedAt: new Date(),
                deployedBy: req.user.id
            });
        }

        await model.save();

        res.json({
            success: true,
            message: model ? 'Model updated' : 'Model created',
            data: model
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to save ML model',
            error: error.message
        });
    }
};

// Acknowledge anomaly notification
exports.acknowledgeNotification = async (req, res) => {
    try {
        const anomaly = await Anomaly.findById(req.params.id);
        if (!anomaly) {
            return res.status(404).json({
                success: false,
                message: 'Anomaly not found'
            });
        }

        const notification = anomaly.notifications.find(
            n => n.user.toString() === req.user.id && !n.acknowledged
        );

        if (notification) {
            notification.acknowledged = true;
            notification.acknowledgedAt = new Date();
            await anomaly.save();
        }

        res.json({
            success: true,
            message: 'Notification acknowledged'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to acknowledge notification',
            error: error.message
        });
    }
};
