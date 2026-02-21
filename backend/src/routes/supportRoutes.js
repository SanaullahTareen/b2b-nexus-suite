const express = require('express');
const router = express.Router();
const {
    createTicket,
    getUserTickets,
    getTicket,
    addTicketMessage,
    updateTicketStatus,
} = require('../controllers/supportController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, createTicket);
router.get('/', protect, getUserTickets);
router.get('/:id', protect, getTicket);
router.post('/:id/messages', protect, addTicketMessage);
router.put('/:id/status', protect, updateTicketStatus);

module.exports = router;
