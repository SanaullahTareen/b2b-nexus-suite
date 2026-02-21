const { ChatRoom, ChatMessage } = require('../models/Chat');

// @desc    Get user's chat rooms
// @route   GET /api/chat/rooms
// @access  Private
const getChatRooms = async (req, res) => {
    try {
        const rooms = await ChatRoom.find({
            participants: req.user.id,
            isActive: true,
        })
            .populate('participants', 'name profileImage role')
            .populate('lastMessage')
            .populate('relatedOrder', 'orderNumber')
            .sort({ updatedAt: -1 });

        res.json(rooms);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Create or get chat room
// @route   POST /api/chat/rooms
// @access  Private
const createChatRoom = async (req, res) => {
    try {
        const { participantId, orderId, type } = req.body;

        // Check if room already exists
        let room = await ChatRoom.findOne({
            participants: { $all: [req.user.id, participantId] },
            type: type || 'buyer_vendor',
        });

        if (!room) {
            room = await ChatRoom.create({
                participants: [req.user.id, participantId],
                type: type || 'buyer_vendor',
                relatedOrder: orderId || null,
            });
        }

        await room.populate('participants', 'name profileImage role');
        res.status(201).json(room);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get messages in a room
// @route   GET /api/chat/rooms/:roomId/messages
// @access  Private
const getMessages = async (req, res) => {
    try {
        const { page = 1, limit = 50 } = req.query;

        const room = await ChatRoom.findById(req.params.roomId);
        if (!room) {
            return res.status(404).json({ message: 'Chat room not found' });
        }

        // Check if user is participant
        if (!room.participants.includes(req.user.id)) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const messages = await ChatMessage.find({ room: req.params.roomId })
            .populate('sender', 'name profileImage')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        res.json(messages.reverse());
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Send message
// @route   POST /api/chat/rooms/:roomId/messages
// @access  Private
const sendMessage = async (req, res) => {
    try {
        const { message, attachments } = req.body;

        const room = await ChatRoom.findById(req.params.roomId);
        if (!room) {
            return res.status(404).json({ message: 'Chat room not found' });
        }

        // Check if user is participant
        if (!room.participants.includes(req.user.id)) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const chatMessage = await ChatMessage.create({
            room: req.params.roomId,
            sender: req.user.id,
            message,
            attachments: attachments || [],
        });

        // Update room's last message
        room.lastMessage = chatMessage._id;
        room.updatedAt = new Date();

        // Update unread count for other participants
        room.participants.forEach(participantId => {
            if (participantId.toString() !== req.user.id) {
                const currentCount = room.unreadCount.get(participantId.toString()) || 0;
                room.unreadCount.set(participantId.toString(), currentCount + 1);
            }
        });

        await room.save();

        await chatMessage.populate('sender', 'name profileImage');
        res.status(201).json(chatMessage);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Mark messages as read
// @route   PUT /api/chat/rooms/:roomId/read
// @access  Private
const markAsRead = async (req, res) => {
    try {
        const room = await ChatRoom.findById(req.params.roomId);
        if (!room) {
            return res.status(404).json({ message: 'Chat room not found' });
        }

        room.unreadCount.set(req.user.id, 0);
        await room.save();

        res.json({ message: 'Marked as read' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getChatRooms,
    createChatRoom,
    getMessages,
    sendMessage,
    markAsRead,
};
