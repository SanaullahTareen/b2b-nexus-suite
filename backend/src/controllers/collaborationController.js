const { CommentThread, ActivityFeed, Mention } = require('../models/Collaboration');

// Create Comment Thread
exports.createThread = async (req, res) => {
    try {
        const { entityType, entityId, title, visibility } = req.body;

        const threadId = `${entityType}_${entityId}_${Date.now()}`;

        const thread = new CommentThread({
            entityType,
            entityId,
            threadId,
            title,
            visibility,
            participants: [{
                user: req.user.id,
                role: 'owner',
                addedAt: new Date()
            }]
        });

        await thread.save();

        res.status(201).json({
            success: true,
            message: 'Thread created',
            data: thread
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to create thread',
            error: error.message
        });
    }
};

// Add Comment
exports.addComment = async (req, res) => {
    try {
        const { threadId, content, parentCommentId, mentions } = req.body;

        const thread = await CommentThread.findOne({ threadId });
        if (!thread) {
            return res.status(404).json({
                success: false,
                message: 'Thread not found'
            });
        }

        const commentId = `comment_${Date.now()}`;

        thread.comments.push({
            id: commentId,
            user: req.user.id,
            content,
            parentCommentId,
            mentions: mentions || [],
            timestamp: new Date()
        });

        await thread.save();

        // Create mentions
        if (mentions && mentions.length > 0) {
            for (const mention of mentions) {
                await Mention.create({
                    mentionedUser: mention.user,
                    mentionedBy: req.user.id,
                    threadId,
                    commentId,
                    entityType: thread.entityType,
                    entityId: thread.entityId,
                    context: content.substring(0, 100)
                });
            }
        }

        // Create activity feed
        await ActivityFeed.create({
            user: req.user.id,
            activityType: 'comment',
            entityType: thread.entityType,
            entityId: thread.entityId,
            threadId,
            commentId,
            actor: req.user.id,
            content
        });

        res.json({
            success: true,
            message: 'Comment added',
            data: thread
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to add comment',
            error: error.message
        });
    }
};

// Get Threads
exports.getThreads = async (req, res) => {
    try {
        const { entityType, entityId, visibility, status } = req.query;
        const query = {};

        if (entityType) query.entityType = entityType;
        if (entityId) query.entityId = entityId;
        if (visibility) query.visibility = visibility;
        if (status) query.status = status;

        const threads = await CommentThread.find(query)
            .populate('participants.user', 'name email')
            .populate('comments.user', 'name email')
            .sort({ updatedAt: -1 });

        res.json({
            success: true,
            count: threads.length,
            data: threads
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch threads',
            error: error.message
        });
    }
};

// Get Activity Feed
exports.getActivityFeed = async (req, res) => {
    try {
        const activities = await ActivityFeed.find({ user: req.user.id })
            .populate('actor', 'name email')
            .sort({ timestamp: -1 })
            .limit(50);

        res.json({
            success: true,
            count: activities.length,
            data: activities
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch activity feed',
            error: error.message
        });
    }
};

// Get Mentions
exports.getMentions = async (req, res) => {
    try {
        const { read } = req.query;
        const query = { mentionedUser: req.user.id };

        if (read !== undefined) query.read = read === 'true';

        const mentions = await Mention.find(query)
            .populate('mentionedBy', 'name email')
            .sort({ timestamp: -1 });

        res.json({
            success: true,
            count: mentions.length,
            data: mentions
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch mentions',
            error: error.message
        });
    }
};

// Mark Mention as Read
exports.markMentionRead = async (req, res) => {
    try {
        await Mention.findByIdAndUpdate(req.params.id, {
            read: true,
            acknowledged: true
        });

        res.json({
            success: true,
            message: 'Mention marked as read'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to update mention',
            error: error.message
        });
    }
};
