const Message = require('../models/Message');
const AuditLog = require('../models/AuditLog');

// @desc    Send message
// @route   POST /api/messages
// @access  Private
const sendMessage = async (req, res) => {
    try {
        const { thread, receiver, content, messageType, attachments, relatedEntity } = req.body;

        const message = await Message.create({
            thread,
            sender: req.user.id,
            receiver,
            content,
            messageType: messageType || 'text',
            attachments: attachments || [],
            relatedEntity,
            metadata: {
                platform: req.headers['user-agent'],
                ipAddress: req.ip
            }
        });

        await message.populate('sender', 'name role');
        await message.populate('receiver', 'name role');

        // Emit via WebSocket (handled by socket.io in server)
        if (global.io) {
            global.io.to(`user_${receiver}`).emit('new_message', message);
        }

        await AuditLog.log({
            entity: 'message',
            entityId: message._id,
            action: 'create',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Sent message in thread: ${thread}`,
            severity: 'low'
        });

        res.status(201).json(message);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get messages for a thread
// @route   GET /api/messages/thread/:threadId
// @access  Private
const getThreadMessages = async (req, res) => {
    try {
        const { threadId } = req.params;
        const { limit = 50, offset = 0 } = req.query;

        const messages = await Message.find({ thread: threadId })
            .populate('sender', 'name role')
            .populate('receiver', 'name role')
            .sort({ createdAt: -1 })
            .skip(parseInt(offset))
            .limit(parseInt(limit));

        // Mark messages as read
        await Message.updateMany(
            { thread: threadId, receiver: req.user.id, isRead: false },
            { isRead: true, readAt: new Date() }
        );

        const totalCount = await Message.countDocuments({ thread: threadId });

        res.json({
            messages: messages.reverse(),
            totalCount,
            hasMore: offset + limit < totalCount
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all conversations for user
// @route   GET /api/messages/conversations
// @access  Private
const getConversations = async (req, res) => {
    try {
        const userId = req.user.id;

        // Get distinct threads where user is sender or receiver
        const messages = await Message.aggregate([
            {
                $match: {
                    $or: [
                        { sender: mongoose.Types.ObjectId(userId) },
                        { receiver: mongoose.Types.ObjectId(userId) }
                    ]
                }
            },
            {
                $sort: { createdAt: -1 }
            },
            {
                $group: {
                    _id: '$thread',
                    lastMessage: { $first: '$$ROOT' },
                    unreadCount: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ['$receiver', mongoose.Types.ObjectId(userId)] },
                                        { $eq: ['$isRead', false] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            {
                $sort: { 'lastMessage.createdAt': -1 }
            }
        ]);

        // Populate sender and receiver details
        await Message.populate(messages, {
            path: 'lastMessage.sender lastMessage.receiver',
            select: 'name role'
        });

        res.json(messages);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Mark message as read
// @route   PUT /api/messages/:id/read
// @access  Private
const markAsRead = async (req, res) => {
    try {
        const message = await Message.findById(req.params.id);

        if (!message) {
            return res.status(404).json({ message: 'Message not found' });
        }

        if (message.receiver.toString() !== req.user.id) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        message.isRead = true;
        message.readAt = new Date();
        await message.save();

        // Emit read receipt via WebSocket
        if (global.io) {
            global.io.to(`user_${message.sender}`).emit('message_read', {
                messageId: message._id,
                readAt: message.readAt
            });
        }

        res.json(message);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Search messages
// @route   GET /api/messages/search
// @access  Private
const searchMessages = async (req, res) => {
    try {
        const { query, thread, startDate, endDate } = req.query;
        const userId = req.user.id;

        let searchQuery = {
            $or: [
                { sender: userId },
                { receiver: userId }
            ]
        };

        if (query) {
            searchQuery.content = { $regex: query, $options: 'i' };
        }

        if (thread) {
            searchQuery.thread = thread;
        }

        if (startDate && endDate) {
            searchQuery.createdAt = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        const messages = await Message.find(searchQuery)
            .populate('sender', 'name role')
            .populate('receiver', 'name role')
            .sort({ createdAt: -1 })
            .limit(100);

        res.json(messages);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get unread message count
// @route   GET /api/messages/unread-count
// @access  Private
const getUnreadCount = async (req, res) => {
    try {
        const count = await Message.countDocuments({
            receiver: req.user.id,
            isRead: false
        });

        res.json({ unreadCount: count });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Upload attachment
// @route   POST /api/messages/upload
// @access  Private
const uploadAttachment = async (req, res) => {
    try {
        // This would integrate with file upload service (S3, Azure Blob, etc.)
        // For now, returning mock response
        const { filename, fileType, size } = req.body;

        const attachment = {
            filename,
            url: `/uploads/${Date.now()}_${filename}`,
            fileType,
            size,
            uploadedBy: req.user.id,
            uploadedAt: new Date()
        };

        await AuditLog.log({
            entity: 'message',
            action: 'upload',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Uploaded file: ${filename}`,
            severity: 'low'
        });

        res.status(201).json(attachment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    sendMessage,
    getThreadMessages,
    getConversations,
    markAsRead,
    searchMessages,
    getUnreadCount,
    uploadAttachment
};
