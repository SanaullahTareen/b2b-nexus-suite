const express = require('express');
const router = express.Router();
const {
    getChatRooms,
    createChatRoom,
    getMessages,
    sendMessage,
    markAsRead,
} = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');

router.get('/rooms', protect, getChatRooms);
router.post('/rooms', protect, createChatRoom);
router.get('/rooms/:roomId/messages', protect, getMessages);
router.post('/rooms/:roomId/messages', protect, sendMessage);
router.patch('/rooms/:roomId/read', protect, markAsRead);

module.exports = router;
