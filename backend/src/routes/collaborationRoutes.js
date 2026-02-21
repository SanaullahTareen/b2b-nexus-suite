const express = require('express');
const router = express.Router();
const collaborationController = require('../controllers/collaborationController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

// Threads
router.post('/threads', collaborationController.createThread);
router.get('/threads', collaborationController.getThreads);

// Comments
router.post('/comments', collaborationController.addComment);

// Activity Feed
router.get('/activity', collaborationController.getActivityFeed);

// Mentions
router.get('/mentions', collaborationController.getMentions);
router.put('/mentions/:id/read', collaborationController.markMentionRead);

module.exports = router;
