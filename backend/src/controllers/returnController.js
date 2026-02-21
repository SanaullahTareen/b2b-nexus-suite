const Return = require('../models/Return');
const Order = require('../models/Order');

// Create return request
exports.createReturn = async (req, res) => {
    try {
        const { orderId, items, returnAddress } = req.body;

        const order = await Order.findById(orderId).populate('vendor');
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (order.buyer.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        const totalRefundAmount = items.reduce((sum, item) => sum + (item.refundAmount || 0), 0);

        const returnRequest = new Return({
            order: orderId,
            customer: req.user._id,
            vendor: order.vendor,
            items,
            returnAddress,
            totalRefundAmount,
            timeline: [{
                status: 'pending',
                timestamp: new Date(),
                note: 'Return request created',
                updatedBy: req.user._id
            }]
        });

        await returnRequest.save();
        res.status(201).json(returnRequest);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get all returns (customer/vendor specific)
exports.getReturns = async (req, res) => {
    try {
        const query = req.user.role === 'vendor'
            ? { vendor: req.user._id }
            : { customer: req.user._id };

        const returns = await Return.find(query)
            .populate('order')
            .populate('customer', 'name email')
            .populate('vendor', 'name email')
            .sort({ createdAt: -1 });

        res.json(returns);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get single return
exports.getReturn = async (req, res) => {
    try {
        const returnRequest = await Return.findById(req.params.id)
            .populate('order')
            .populate('customer', 'name email')
            .populate('vendor', 'name email')
            .populate('items.product');

        if (!returnRequest) {
            return res.status(404).json({ message: 'Return not found' });
        }

        res.json(returnRequest);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Update return status (vendor/admin)
exports.updateReturnStatus = async (req, res) => {
    try {
        const { status, notes, shippingLabel, inspection } = req.body;

        const returnRequest = await Return.findById(req.params.id);
        if (!returnRequest) {
            return res.status(404).json({ message: 'Return not found' });
        }

        if (req.user.role === 'vendor' && returnRequest.vendor.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        returnRequest.status = status;
        if (shippingLabel) returnRequest.shippingLabel = shippingLabel;
        if (inspection) returnRequest.inspection = inspection;

        returnRequest.timeline.push({
            status,
            timestamp: new Date(),
            note: notes || `Status updated to ${status}`,
            updatedBy: req.user._id
        });

        await returnRequest.save();
        res.json(returnRequest);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Process refund
exports.processRefund = async (req, res) => {
    try {
        const returnRequest = await Return.findById(req.params.id);
        if (!returnRequest) {
            return res.status(404).json({ message: 'Return not found' });
        }

        if (returnRequest.status !== 'completed') {
            return res.status(400).json({ message: 'Return must be completed before refund' });
        }

        // Process refund logic here (integrate with payment gateway)
        returnRequest.refundProcessed = true;
        returnRequest.refundDate = new Date();

        // Generate credit note
        returnRequest.creditNote = {
            noteNumber: `CN-${Date.now()}`,
            amount: returnRequest.totalRefundAmount,
            issueDate: new Date()
        };

        returnRequest.timeline.push({
            status: 'refunded',
            timestamp: new Date(),
            note: `Refund processed: $${returnRequest.totalRefundAmount}`,
            updatedBy: req.user._id
        });

        await returnRequest.save();
        res.json(returnRequest);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
