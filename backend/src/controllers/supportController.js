const SupportTicket = require('../models/SupportTicket');

// @desc    Create support ticket
// @route   POST /api/support/tickets
// @access  Private
const createTicket = async (req, res) => {
    try {
        const { subject, description, category, priority, relatedOrder, attachments } = req.body;

        const ticket = await SupportTicket.create({
            user: req.user.id,
            subject,
            description,
            category,
            priority: priority || 'medium',
            relatedOrder,
            attachments: attachments || [],
        });

        res.status(201).json(ticket);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get user's tickets
// @route   GET /api/support/tickets
// @access  Private
const getUserTickets = async (req, res) => {
    try {
        const { status } = req.query;
        const query = { user: req.user.id };

        if (status) {
            query.status = status;
        }

        const tickets = await SupportTicket.find(query)
            .sort({ createdAt: -1 })
            .populate('relatedOrder', 'orderNumber');

        res.json(tickets);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get single ticket
// @route   GET /api/support/tickets/:id
// @access  Private
const getTicket = async (req, res) => {
    try {
        const ticket = await SupportTicket.findById(req.params.id)
            .populate('user', 'name email')
            .populate('assignedTo', 'name email')
            .populate('relatedOrder')
            .populate('messages.sender', 'name');

        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        // Check authorization
        if (ticket.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.json(ticket);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Add message to ticket
// @route   POST /api/support/tickets/:id/messages
// @access  Private
const addTicketMessage = async (req, res) => {
    try {
        const { message, attachments } = req.body;

        const ticket = await SupportTicket.findById(req.params.id);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        // Check authorization
        if (ticket.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }

        ticket.messages.push({
            sender: req.user.id,
            message,
            attachments: attachments || [],
            isInternal: req.user.role === 'admin' && req.body.isInternal,
        });

        await ticket.save();
        await ticket.populate('messages.sender', 'name');

        res.json(ticket);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update ticket status (Admin)
// @route   PUT /api/support/tickets/:id/status
// @access  Private (Admin)
const updateTicketStatus = async (req, res) => {
    try {
        const { status } = req.body;

        const ticket = await SupportTicket.findById(req.params.id);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        ticket.status = status;
        if (status === 'resolved') {
            ticket.resolvedAt = new Date();
        }
        await ticket.save();

        res.json(ticket);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    createTicket,
    getUserTickets,
    getTicket,
    addTicketMessage,
    updateTicketStatus,
};
