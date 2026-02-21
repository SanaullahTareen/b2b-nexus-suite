const mongoose = require('mongoose');

// Collaborative Comment/Thread Schema
const commentThreadSchema = new mongoose.Schema({
    entityType: {
        type: String,
        enum: ['contract', 'rfq', 'order', 'invoice', 'product', 'dispute', 'other'],
        required: true
    },
    entityId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        refPath: 'entityType'
    },
    threadId: {
        type: String,
        unique: true,
        required: true
    },
    title: String,
    visibility: {
        type: String,
        enum: ['internal', 'external', 'private', 'public'],
        default: 'internal'
    },
    participants: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        role: {
            type: String,
            enum: ['owner', 'participant', 'viewer']
        },
        addedAt: Date,
        lastRead: Date
    }],
    comments: [{
        id: String,
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        content: {
            type: String,
            required: true
        },
        contentType: {
            type: String,
            enum: ['text', 'markdown', 'html'],
            default: 'text'
        },
        parentCommentId: String, // For nested replies
        mentions: [{
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            position: Number // Character position in content
        }],
        attachments: [{
            type: String,
            url: String,
            filename: String,
            size: Number,
            uploadedAt: Date
        }],
        reactions: [{
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            emoji: String,
            timestamp: Date
        }],
        edited: Boolean,
        editedAt: Date,
        deleted: Boolean,
        deletedAt: Date,
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    status: {
        type: String,
        enum: ['open', 'resolved', 'closed', 'archived'],
        default: 'open'
    },
    resolvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    resolvedAt: Date,
    tags: [String],
    priority: {
        type: String,
        enum: ['low', 'normal', 'high', 'urgent']
    },
    metadata: mongoose.Schema.Types.Mixed
}, {
    timestamps: true
});

commentThreadSchema.index({ entityType: 1, entityId: 1 });
commentThreadSchema.index({ 'participants.user': 1 });
commentThreadSchema.index({ status: 1 });

// Activity Feed Schema
const activityFeedSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    activityType: {
        type: String,
        enum: ['comment', 'mention', 'reply', 'status_change', 'assignment', 'attachment', 'reaction', 'edit', 'delete'],
        required: true
    },
    entityType: String,
    entityId: mongoose.Schema.Types.ObjectId,
    threadId: String,
    commentId: String,
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    content: String,
    metadata: mongoose.Schema.Types.Mixed,
    read: {
        type: Boolean,
        default: false
    },
    readAt: Date,
    timestamp: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

activityFeedSchema.index({ user: 1, timestamp: -1 });
activityFeedSchema.index({ read: 1 });

// Mention Notification Schema
const mentionSchema = new mongoose.Schema({
    mentionedUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    mentionedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    threadId: {
        type: String,
        required: true
    },
    commentId: {
        type: String,
        required: true
    },
    entityType: String,
    entityId: mongoose.Schema.Types.ObjectId,
    context: String, // Snippet of text around mention
    read: {
        type: Boolean,
        default: false
    },
    acknowledged: Boolean,
    timestamp: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

mentionSchema.index({ mentionedUser: 1, read: 1 });
mentionSchema.index({ timestamp: -1 });

const CommentThread = mongoose.model('CommentThread', commentThreadSchema);
const ActivityFeed = mongoose.model('ActivityFeed', activityFeedSchema);
const Mention = mongoose.model('Mention', mentionSchema);

module.exports = { CommentThread, ActivityFeed, Mention };
