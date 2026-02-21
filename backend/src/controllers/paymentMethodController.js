const PaymentMethod = require('../models/PaymentMethod');

// Get all payment methods for a user
exports.getPaymentMethods = async (req, res) => {
    try {
        const paymentMethods = await PaymentMethod.find({
            user: req.user.userId
        }).sort('-isDefault -createdAt');

        res.json(paymentMethods);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch payment methods', error: error.message });
    }
};

// Get single payment method
exports.getPaymentMethod = async (req, res) => {
    try {
        const paymentMethod = await PaymentMethod.findOne({
            _id: req.params.id,
            user: req.user.userId
        });

        if (!paymentMethod) {
            return res.status(404).json({ message: 'Payment method not found' });
        }

        res.json(paymentMethod);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch payment method', error: error.message });
    }
};

// Add payment method
exports.addPaymentMethod = async (req, res) => {
    try {
        const paymentMethod = new PaymentMethod({
            ...req.body,
            user: req.user.userId
        });

        await paymentMethod.save();
        res.status(201).json(paymentMethod);
    } catch (error) {
        res.status(400).json({ message: 'Failed to add payment method', error: error.message });
    }
};

// Update payment method
exports.updatePaymentMethod = async (req, res) => {
    try {
        const paymentMethod = await PaymentMethod.findOneAndUpdate(
            { _id: req.params.id, user: req.user.userId },
            req.body,
            { new: true, runValidators: true }
        );

        if (!paymentMethod) {
            return res.status(404).json({ message: 'Payment method not found' });
        }

        res.json(paymentMethod);
    } catch (error) {
        res.status(400).json({ message: 'Failed to update payment method', error: error.message });
    }
};

// Delete payment method
exports.deletePaymentMethod = async (req, res) => {
    try {
        const paymentMethod = await PaymentMethod.findOneAndDelete({
            _id: req.params.id,
            user: req.user.userId
        });

        if (!paymentMethod) {
            return res.status(404).json({ message: 'Payment method not found' });
        }

        res.json({ message: 'Payment method deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to delete payment method', error: error.message });
    }
};

// Set default payment method
exports.setDefaultPaymentMethod = async (req, res) => {
    try {
        // Unset all defaults
        await PaymentMethod.updateMany(
            { user: req.user.userId },
            { isDefault: false }
        );

        // Set new default
        const paymentMethod = await PaymentMethod.findOneAndUpdate(
            { _id: req.params.id, user: req.user.userId },
            { isDefault: true },
            { new: true }
        );

        if (!paymentMethod) {
            return res.status(404).json({ message: 'Payment method not found' });
        }

        res.json(paymentMethod);
    } catch (error) {
        res.status(500).json({ message: 'Failed to set default payment method', error: error.message });
    }
};

// Verify payment method (for bank accounts, etc.)
exports.verifyPaymentMethod = async (req, res) => {
    try {
        const { verificationCode } = req.body;

        // Here you would integrate with your payment gateway
        // For now, we'll just mark as verified
        const paymentMethod = await PaymentMethod.findOneAndUpdate(
            { _id: req.params.id, user: req.user.userId },
            {
                verified: true,
                verificationDate: new Date(),
                status: 'active'
            },
            { new: true }
        );

        if (!paymentMethod) {
            return res.status(404).json({ message: 'Payment method not found' });
        }

        res.json(paymentMethod);
    } catch (error) {
        res.status(500).json({ message: 'Failed to verify payment method', error: error.message });
    }
};
