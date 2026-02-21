const ShipmentTracking = require('../models/ShipmentTracking');
const Order = require('../models/Order');
const AuditLog = require('../models/AuditLog');

// @desc    Create shipment tracking
// @route   POST /api/shipments
// @access  Private (Vendor/Admin)
const createShipment = async (req, res) => {
    try {
        const order = await Order.findById(req.body.order);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Check if vendor owns this order
        if (req.user.role === 'vendor' && order.vendor.toString() !== req.user.id) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        const shipment = await ShipmentTracking.create(req.body);

        // Calculate carbon footprint
        shipment.calculateCarbonFootprint();
        await shipment.save();

        await AuditLog.log({
            entity: 'shipment',
            entityId: shipment._id,
            action: 'create',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Created shipment tracking: ${shipment.trackingNumber}`,
            severity: 'medium'
        });

        res.status(201).json(shipment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get shipments
// @route   GET /api/shipments
// @access  Private
const getShipments = async (req, res) => {
    try {
        let query = {};

        if (req.user.role === 'vendor') {
            // Get orders for this vendor
            const orders = await Order.find({ vendor: req.user.id }).select('_id');
            query.order = { $in: orders.map(o => o._id) };
        } else if (req.user.role === 'customer') {
            // Get orders for this customer
            const orders = await Order.find({ customer: req.user.id }).select('_id');
            query.order = { $in: orders.map(o => o._id) };
        }

        const shipments = await ShipmentTracking.find(query)
            .populate('order')
            .sort({ createdAt: -1 });

        res.json(shipments);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get shipment by tracking number
// @route   GET /api/shipments/:trackingNumber
// @access  Private
const getShipmentByTracking = async (req, res) => {
    try {
        const shipment = await ShipmentTracking.findOne({
            trackingNumber: req.params.trackingNumber
        }).populate('order');

        if (!shipment) {
            return res.status(404).json({ message: 'Shipment not found' });
        }

        // Check visibility permissions
        const order = await Order.findById(shipment.order);
        if (req.user.role === 'customer' && order.customer.toString() !== req.user.id) {
            return res.status(401).json({ message: 'Not authorized' });
        }
        if (req.user.role === 'vendor' && order.vendor.toString() !== req.user.id) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        res.json(shipment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Add milestone to shipment
// @route   POST /api/shipments/:id/milestone
// @access  Private (Vendor/Admin)
const addMilestone = async (req, res) => {
    try {
        const shipment = await ShipmentTracking.findById(req.params.id);

        if (!shipment) {
            return res.status(404).json({ message: 'Shipment not found' });
        }

        shipment.milestones.push({
            ...req.body,
            completedBy: req.user.id,
            timestamp: new Date()
        });

        // Update status based on milestone
        const milestoneStageMap = {
            dispatched: 'picked_up',
            in_transit: 'in_transit',
            out_for_delivery: 'out_for_delivery',
            delivered: 'delivered'
        };

        if (milestoneStageMap[req.body.stage]) {
            shipment.status = milestoneStageMap[req.body.stage];
        }

        // Update production status
        if (req.body.stage === 'production_started') {
            shipment.production.status = 'in_progress';
            shipment.production.startDate = new Date();
        } else if (req.body.stage === 'production_completed') {
            shipment.production.status = 'completed';
            shipment.production.completionDate = new Date();
            shipment.production.progressPercent = 100;
        }

        await shipment.save();

        await AuditLog.log({
            entity: 'shipment',
            entityId: shipment._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Added milestone ${req.body.stage} to shipment: ${shipment.trackingNumber}`,
            severity: 'low'
        });

        res.json(shipment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update QC status
// @route   PUT /api/shipments/:id/qc
// @access  Private (Vendor/Admin)
const updateQC = async (req, res) => {
    try {
        const shipment = await ShipmentTracking.findById(req.params.id);

        if (!shipment) {
            return res.status(404).json({ message: 'Shipment not found' });
        }

        shipment.qualityControl = {
            ...shipment.qualityControl,
            ...req.body,
            inspectionDate: new Date()
        };

        shipment.production.qcStatus = req.body.status;

        await shipment.save();

        await AuditLog.log({
            entity: 'shipment',
            entityId: shipment._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Updated QC status for shipment: ${shipment.trackingNumber}`,
            severity: 'medium',
            compliance: { requiresReview: true }
        });

        res.json(shipment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Report issue
// @route   POST /api/shipments/:id/issue
// @access  Private
const reportIssue = async (req, res) => {
    try {
        const shipment = await ShipmentTracking.findById(req.params.id);

        if (!shipment) {
            return res.status(404).json({ message: 'Shipment not found' });
        }

        shipment.issues.push({
            ...req.body,
            reportedBy: req.user.id,
            reportedAt: new Date()
        });

        await shipment.save();

        await AuditLog.log({
            entity: 'shipment',
            entityId: shipment._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Reported issue for shipment: ${shipment.trackingNumber}`,
            severity: 'high'
        });

        res.json(shipment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get shipment analytics
// @route   GET /api/shipments/analytics
// @access  Private (Admin/Vendor)
const getShipmentAnalytics = async (req, res) => {
    try {
        let query = {};

        if (req.user.role === 'vendor') {
            const orders = await Order.find({ vendor: req.user.id }).select('_id');
            query.order = { $in: orders.map(o => o._id) };
        }

        const shipments = await ShipmentTracking.find(query);

        const analytics = {
            total: shipments.length,
            byStatus: {
                pending: shipments.filter(s => s.status === 'pending').length,
                in_transit: shipments.filter(s => s.status === 'in_transit').length,
                delivered: shipments.filter(s => s.status === 'delivered').length,
                failed: shipments.filter(s => s.status === 'failed').length
            },
            averageCarbonFootprint: shipments.reduce((sum, s) => sum + (s.environmental?.carbonFootprint || 0), 0) / shipments.length,
            totalCarbonFootprint: shipments.reduce((sum, s) => sum + (s.environmental?.carbonFootprint || 0), 0),
            issuesReported: shipments.reduce((sum, s) => sum + s.issues.length, 0),
            onTimeDelivery: {
                total: shipments.filter(s => s.status === 'delivered').length,
                onTime: shipments.filter(s => {
                    if (s.status !== 'delivered') return false;
                    return s.shipmentDetails?.actualDeliveryDate <= s.shipmentDetails?.estimatedDeliveryDate;
                }).length
            },
            byMethod: {
                air: shipments.filter(s => s.shipmentDetails?.method === 'air').length,
                sea: shipments.filter(s => s.shipmentDetails?.method === 'sea').length,
                road: shipments.filter(s => s.shipmentDetails?.method === 'road').length,
                express: shipments.filter(s => s.shipmentDetails?.method === 'express').length
            }
        };

        analytics.onTimeDelivery.percentage = analytics.onTimeDelivery.total > 0
            ? ((analytics.onTimeDelivery.onTime / analytics.onTimeDelivery.total) * 100).toFixed(2)
            : 0;

        res.json(analytics);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    createShipment,
    getShipments,
    getShipmentByTracking,
    addMilestone,
    updateQC,
    reportIssue,
    getShipmentAnalytics
};
