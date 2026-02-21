const express = require('express');
const router = express.Router();
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/authMiddleware');

// @desc    Get audit logs with filtering
// @route   GET /api/audit-logs
// @access  Private (Admin only)
router.get('/', protect, authorize('admin'), async (req, res) => {
    try {
        const { entity, severity, action, startDate, endDate, actor, limit = 100 } = req.query;

        let query = {};

        if (entity) query.entity = entity;
        if (severity) query.severity = severity;
        if (action) query.action = action;
        if (actor) query.actor = actor;

        if (startDate && endDate) {
            query.createdAt = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        const logs = await AuditLog.find(query)
            .sort({ createdAt: -1 })
            .limit(parseInt(limit));

        res.json(logs);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @desc    Get user activity
// @route   GET /api/audit-logs/user/:userId
// @access  Private (Admin only)
router.get('/user/:userId', protect, authorize('admin'), async (req, res) => {
    try {
        const { days = 30 } = req.query;
        const logs = await AuditLog.getUserActivity(req.params.userId, parseInt(days));
        res.json(logs);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @desc    Get entity history
// @route   GET /api/audit-logs/entity/:entity/:entityId
// @access  Private
router.get('/entity/:entity/:entityId', protect, async (req, res) => {
    try {
        const logs = await AuditLog.getEntityHistory(
            req.params.entity,
            req.params.entityId
        );
        res.json(logs);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @desc    Get compliance review logs
// @route   GET /api/audit-logs/compliance
// @access  Private (Admin only)
router.get('/compliance', protect, authorize('admin'), async (req, res) => {
    try {
        const logs = await AuditLog.find({
            'compliance.requiresReview': true
        }).sort({ createdAt: -1 });

        res.json(logs);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
