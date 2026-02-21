const Dispute = require('../models/Dispute');
const AuditLog = require('../models/AuditLog');

// @desc    Create dispute
// @route   POST /api/disputes
// @access  Private
const createDispute = async (req, res) => {
    try {
        const disputeData = {
            ...req.body,
            raisedBy: req.user.id,
            involvedParties: [
                { user: req.user.id, role: 'complainant' },
                { user: req.body.againstParty, role: 'respondent' }
            ],
            timeline: [{
                action: 'Dispute created',
                performedBy: req.user.id,
                timestamp: new Date(),
                notes: 'Initial dispute submission'
            }]
        };

        const dispute = await Dispute.create(disputeData);

        await AuditLog.log({
            entity: 'dispute',
            entityId: dispute._id,
            action: 'create',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Created dispute: ${dispute.disputeNumber}`,
            severity: 'high',
            compliance: { requiresReview: true }
        });

        // Notify involved parties via WebSocket
        if (global.io) {
            global.io.to(`user_${req.body.againstParty}`).emit('new_dispute', dispute);
        }

        res.status(201).json(dispute);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get disputes
// @route   GET /api/disputes
// @access  Private
const getDisputes = async (req, res) => {
    try {
        let query = {};

        if (req.user.role === 'admin') {
            // Admin sees all disputes
        } else {
            // Users see disputes they're involved in
            query.$or = [
                { raisedBy: req.user.id },
                { againstParty: req.user.id },
                { 'involvedParties.user': req.user.id }
            ];
        }

        const { status, priority, category } = req.query;
        if (status) query.status = status;
        if (priority) query.priority = priority;
        if (category) query.category = category;

        const disputes = await Dispute.find(query)
            .populate('raisedBy', 'name email role')
            .populate('againstParty', 'name email role')
            .populate('assignedTo', 'name email')
            .sort({ createdAt: -1 });

        res.json(disputes);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get dispute by ID
// @route   GET /api/disputes/:id
// @access  Private
const getDisputeById = async (req, res) => {
    try {
        const dispute = await Dispute.findById(req.params.id)
            .populate('raisedBy', 'name email role')
            .populate('againstParty', 'name email role')
            .populate('assignedTo', 'name email')
            .populate('involvedParties.user', 'name email role')
            .populate('timeline.performedBy', 'name')
            .populate('evidence.uploadedBy', 'name');

        if (!dispute) {
            return res.status(404).json({ message: 'Dispute not found' });
        }

        // Check permissions
        const isInvolved = dispute.raisedBy._id.toString() === req.user.id ||
            dispute.againstParty._id.toString() === req.user.id ||
            dispute.involvedParties.some(p => p.user._id.toString() === req.user.id) ||
            req.user.role === 'admin';

        if (!isInvolved) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        res.json(dispute);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update dispute status
// @route   PUT /api/disputes/:id/status
// @access  Private
const updateDisputeStatus = async (req, res) => {
    try {
        const dispute = await Dispute.findById(req.params.id);

        if (!dispute) {
            return res.status(404).json({ message: 'Dispute not found' });
        }

        const { status, notes } = req.body;

        dispute.status = status;
        dispute.timeline.push({
            action: `Status changed to ${status}`,
            performedBy: req.user.id,
            timestamp: new Date(),
            notes: notes || ''
        });

        await dispute.save();

        await AuditLog.log({
            entity: 'dispute',
            entityId: dispute._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Updated dispute status to: ${status}`,
            severity: 'medium'
        });

        // Notify involved parties
        if (global.io) {
            global.io.to(`user_${dispute.raisedBy}`).emit('dispute_update', dispute);
            global.io.to(`user_${dispute.againstParty}`).emit('dispute_update', dispute);
        }

        res.json(dispute);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Add evidence to dispute
// @route   POST /api/disputes/:id/evidence
// @access  Private
const addEvidence = async (req, res) => {
    try {
        const dispute = await Dispute.findById(req.params.id);

        if (!dispute) {
            return res.status(404).json({ message: 'Dispute not found' });
        }

        const evidence = {
            ...req.body,
            uploadedBy: req.user.id,
            uploadedAt: new Date()
        };

        dispute.evidence.push(evidence);
        dispute.timeline.push({
            action: 'Evidence added',
            performedBy: req.user.id,
            timestamp: new Date(),
            notes: `Added ${req.body.type}: ${req.body.filename}`
        });

        await dispute.save();

        await AuditLog.log({
            entity: 'dispute',
            entityId: dispute._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Added evidence to dispute: ${dispute.disputeNumber}`,
            severity: 'medium'
        });

        res.json(dispute);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Resolve dispute
// @route   PUT /api/disputes/:id/resolve
// @access  Private (Admin)
const resolveDispute = async (req, res) => {
    try {
        const dispute = await Dispute.findById(req.params.id);

        if (!dispute) {
            return res.status(404).json({ message: 'Dispute not found' });
        }

        const { resolutionType, summary, compensationAmount } = req.body;

        dispute.status = 'resolved';
        dispute.resolution = {
            resolvedBy: req.user.id,
            resolvedAt: new Date(),
            resolutionType,
            summary,
            compensationAmount: compensationAmount || 0
        };

        dispute.timeline.push({
            action: 'Dispute resolved',
            performedBy: req.user.id,
            timestamp: new Date(),
            notes: `Resolution: ${resolutionType}`
        });

        await dispute.save();

        await AuditLog.log({
            entity: 'dispute',
            entityId: dispute._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Resolved dispute: ${dispute.disputeNumber}`,
            severity: 'high',
            compliance: { requiresReview: true }
        });

        // Notify involved parties
        if (global.io) {
            global.io.to(`user_${dispute.raisedBy}`).emit('dispute_resolved', dispute);
            global.io.to(`user_${dispute.againstParty}`).emit('dispute_resolved', dispute);
        }

        res.json(dispute);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Escalate dispute
// @route   PUT /api/disputes/:id/escalate
// @access  Private (Admin)
const escalateDispute = async (req, res) => {
    try {
        const dispute = await Dispute.findById(req.params.id);

        if (!dispute) {
            return res.status(404).json({ message: 'Dispute not found' });
        }

        const { escalatedTo, reason } = req.body;

        dispute.status = 'escalated';
        dispute.escalation = {
            isEscalated: true,
            escalatedAt: new Date(),
            escalatedTo,
            reason
        };

        dispute.timeline.push({
            action: 'Dispute escalated',
            performedBy: req.user.id,
            timestamp: new Date(),
            notes: `Escalated to: ${escalatedTo}`
        });

        await dispute.save();

        await AuditLog.log({
            entity: 'dispute',
            entityId: dispute._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Escalated dispute: ${dispute.disputeNumber}`,
            severity: 'critical',
            compliance: { requiresReview: true }
        });

        res.json(dispute);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    createDispute,
    getDisputes,
    getDisputeById,
    updateDisputeStatus,
    addEvidence,
    resolveDispute,
    escalateDispute
};
