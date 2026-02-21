const { Notification, NotificationPreference } = require('../models/Notification');
const notificationService = require('../utils/notificationService');

// Get notifications for current user
exports.getNotifications = async (req, res) => {
    try {
        const { read, type, priority, limit = 50, offset = 0 } = req.query;
        const query = { recipient: req.user.userId };

        if (read !== undefined) {
            query.read = read === 'true';
        }

        if (type) {
            query.type = type;
        }

        if (priority) {
            query.priority = priority;
        }

        const notifications = await Notification.find(query)
            .sort('-createdAt')
            .limit(parseInt(limit))
            .skip(parseInt(offset));

        const unreadCount = await Notification.countDocuments({
            recipient: req.user.userId,
            read: false
        });

        res.json({
            notifications,
            unreadCount,
            hasMore: notifications.length === parseInt(limit)
        });
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch notifications', error: error.message });
    }
};

// Mark notification as read
exports.markAsRead = async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, recipient: req.user.userId },
            { read: true, readAt: new Date() },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }

        res.json(notification);
    } catch (error) {
        res.status(500).json({ message: 'Failed to mark as read', error: error.message });
    }
};

// Mark all as read
exports.markAllAsRead = async (req, res) => {
    try {
        const result = await Notification.updateMany(
            { recipient: req.user.userId, read: false },
            { read: true, readAt: new Date() }
        );

        res.json({ message: 'All notifications marked as read', count: result.modifiedCount });
    } catch (error) {
        res.status(500).json({ message: 'Failed to mark all as read', error: error.message });
    }
};

// Delete notification
exports.deleteNotification = async (req, res) => {
    try {
        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            recipient: req.user.userId
        });

        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }

        res.json({ message: 'Notification deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to delete notification', error: error.message });
    }
};

// Get notification preferences
exports.getPreferences = async (req, res) => {
    try {
        let prefs = await NotificationPreference.findOne({ user: req.user.userId });

        if (!prefs) {
            prefs = new NotificationPreference({ user: req.user.userId });
            await prefs.save();
        }

        res.json(prefs);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch preferences', error: error.message });
    }
};

// Update notification preferences
exports.updatePreferences = async (req, res) => {
    try {
        let prefs = await NotificationPreference.findOne({ user: req.user.userId });

        if (!prefs) {
            prefs = new NotificationPreference({
                user: req.user.userId,
                ...req.body
            });
        } else {
            Object.assign(prefs, req.body);
        }

        await prefs.save();
        res.json(prefs);
    } catch (error) {
        res.status(400).json({ message: 'Failed to update preferences', error: error.message });
    }
};

// Send test notification (admin only)
exports.sendTestNotification = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin only' });
        }

        const notification = await notificationService.send({
            recipient: req.body.recipient || req.user.userId,
            type: 'system_announcement',
            title: 'Test Notification',
            message: 'This is a test notification',
            priority: 'normal'
        });

        res.json(notification);
    } catch (error) {
        res.status(500).json({ message: 'Failed to send test notification', error: error.message });
    }
};

// Broadcast announcement (admin only)
exports.broadcastAnnouncement = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin only' });
        }

        const { title, message, priority, targetRole } = req.body;
        const User = require('../models/User');

        // Get target users
        const query = {};
        if (targetRole) {
            query.role = targetRole;
        }

        const users = await User.find(query).select('_id');
        const recipients = users.map(u => u._id);

        // Send to all
        const results = await notificationService.sendBulk(recipients, {
            type: 'system_announcement',
            title,
            message,
            priority: priority || 'normal'
        });

        res.json({
            message: 'Announcement sent',
            sentTo: recipients.length,
            results: results.map(r => r.status)
        });
    } catch (error) {
        res.status(500).json({ message: 'Failed to broadcast announcement', error: error.message });
    }
};
