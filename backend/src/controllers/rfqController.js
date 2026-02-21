const RFQ = require('../models/RFQ');
const Quote = require('../models/Quote');
const AuditLog = require('../models/AuditLog');

// @desc    Create new RFQ
// @route   POST /api/rfq
// @access  Private (Customer)
const createRFQ = async (req, res) => {
    try {
        const rfq = await RFQ.create({
            ...req.body,
            buyer: req.user.id,
            stakeholders: [{
                user: req.user.id,
                role: 'creator',
                permissions: ['edit', 'invite', 'close']
            }]
        });

        await AuditLog.log({
            entity: 'rfq',
            entityId: rfq._id,
            action: 'create',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Created RFQ: ${rfq.rfqNumber}`,
            severity: 'medium'
        });

        res.status(201).json(rfq);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all RFQs
// @route   GET /api/rfq
// @access  Private
const getRFQs = async (req, res) => {
    try {
        let query = {};

        if (req.user.role === 'customer') {
            query = { buyer: req.user.id };
        } else if (req.user.role === 'vendor') {
            query = {
                $or: [
                    { invitedVendors: req.user.id },
                    { status: 'published' }
                ]
            };
        }

        const rfqs = await RFQ.find(query)
            .populate('buyer', 'name email')
            .populate('invitedVendors', 'name businessDetails')
            .populate({
                path: 'quotes',
                populate: { path: 'vendor', select: 'name' }
            })
            .sort({ createdAt: -1 });

        res.json(rfqs);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get RFQ by ID
// @route   GET /api/rfq/:id
// @access  Private
const getRFQById = async (req, res) => {
    try {
        const rfq = await RFQ.findById(req.params.id)
            .populate('buyer', 'name email')
            .populate('invitedVendors', 'name businessDetails')
            .populate({
                path: 'quotes',
                populate: { path: 'vendor', select: 'name businessDetails' }
            })
            .populate('stakeholders.user', 'name email role');

        if (!rfq) {
            return res.status(404).json({ message: 'RFQ not found' });
        }

        // Check permissions
        const isStakeholder = rfq.stakeholders.some(s => s.user._id.toString() === req.user.id);
        const isInvited = rfq.invitedVendors.some(v => v._id.toString() === req.user.id);
        const isPublic = rfq.status === 'published';

        if (!isStakeholder && !isInvited && !isPublic && req.user.role !== 'admin') {
            return res.status(401).json({ message: 'Not authorized' });
        }

        res.json(rfq);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update RFQ
// @route   PUT /api/rfq/:id
// @access  Private (Buyer)
const updateRFQ = async (req, res) => {
    try {
        const rfq = await RFQ.findById(req.params.id);

        if (!rfq) {
            return res.status(404).json({ message: 'RFQ not found' });
        }

        if (rfq.buyer.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(401).json({ message: 'Not authorized' });
        }

        Object.assign(rfq, req.body);
        await rfq.save();

        await AuditLog.log({
            entity: 'rfq',
            entityId: rfq._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Updated RFQ: ${rfq.rfqNumber}`,
            severity: 'low'
        });

        res.json(rfq);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Close RFQ
// @route   PUT /api/rfq/:id/close
// @access  Private (Buyer)
const closeRFQ = async (req, res) => {
    try {
        const rfq = await RFQ.findById(req.params.id);

        if (!rfq) {
            return res.status(404).json({ message: 'RFQ not found' });
        }

        if (rfq.buyer.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(401).json({ message: 'Not authorized' });
        }

        rfq.status = 'closed';
        rfq.selectedQuote = req.body.selectedQuoteId;
        await rfq.save();

        await AuditLog.log({
            entity: 'rfq',
            entityId: rfq._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Closed RFQ: ${rfq.rfqNumber}`,
            severity: 'medium'
        });

        res.json(rfq);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Submit quote for RFQ
// @route   POST /api/rfq/:id/quote
// @access  Private (Vendor)
const submitQuote = async (req, res) => {
    try {
        const rfq = await RFQ.findById(req.params.id);

        if (!rfq) {
            return res.status(404).json({ message: 'RFQ not found' });
        }

        if (rfq.status !== 'published' && rfq.status !== 'quotes_received') {
            return res.status(400).json({ message: 'RFQ is not accepting quotes' });
        }

        const quote = await Quote.create({
            ...req.body,
            rfq: rfq._id,
            vendor: req.user.id,
            status: 'submitted'
        });

        rfq.quotes.push(quote._id);
        rfq.status = 'quotes_received';
        await rfq.save();

        await AuditLog.log({
            entity: 'quote',
            entityId: quote._id,
            action: 'create',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Submitted quote ${quote.quoteNumber} for RFQ: ${rfq.rfqNumber}`,
            severity: 'medium'
        });

        res.status(201).json(quote);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Compare quotes
// @route   GET /api/rfq/:id/compare
// @access  Private (Buyer/Admin)
const compareQuotes = async (req, res) => {
    try {
        const rfq = await RFQ.findById(req.params.id)
            .populate({
                path: 'quotes',
                populate: { path: 'vendor', select: 'name businessDetails' }
            });

        if (!rfq) {
            return res.status(404).json({ message: 'RFQ not found' });
        }

        if (rfq.buyer.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(401).json({ message: 'Not authorized' });
        }

        // Create comparison matrix
        const comparison = {
            rfq: {
                number: rfq.rfqNumber,
                title: rfq.title
            },
            quotes: rfq.quotes.map(quote => ({
                quoteNumber: quote.quoteNumber,
                vendor: quote.vendor?.name,
                totalCost: quote.pricing?.totalCost,
                landedCost: quote.pricing?.landedCost,
                leadTime: quote.items[0]?.leadTime,
                paymentTerms: quote.paymentTerms,
                estimatedDelivery: quote.deliveryTerms?.estimatedDelivery,
                score: quote.score?.overall,
                status: quote.status
            })),
            summary: {
                lowestPrice: Math.min(...rfq.quotes.map(q => q.pricing?.landedCost || Infinity)),
                fastestDelivery: Math.min(...rfq.quotes.map(q => q.items[0]?.leadTime || Infinity)),
                highestRated: Math.max(...rfq.quotes.map(q => q.score?.overall || 0))
            }
        };

        res.json(comparison);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    createRFQ,
    getRFQs,
    getRFQById,
    updateRFQ,
    closeRFQ,
    submitQuote,
    compareQuotes
};
