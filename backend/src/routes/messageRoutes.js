const express = require('express');
const router = express.Router();
const {
    sendMessage,
    getThreadMessages,
    getConversations,
    markAsRead,
    searchMessages,
    getUnreadCount,
    uploadAttachment
} = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, sendMessage);
router.get('/conversations', protect, getConversations);
router.get('/thread/:threadId', protect, getThreadMessages);
router.get('/search', protect, searchMessages);
router.get('/unread-count', protect, getUnreadCount);
router.put('/:id/read', protect, markAsRead);
router.post('/upload', protect, uploadAttachment);

module.exports = router;
