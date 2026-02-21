const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');

// @desc    Get current user's wallet
// @route   GET /api/wallet
// @access  Private (Vendor)
const getMyWallet = async (req, res) => {
    try {
        let wallet = await Wallet.findOne({ user: req.user.id });

        if (!wallet) {
            // Create wallet if it doesn't exist (First time access)
            wallet = await Wallet.create({ user: req.user.id });
        }

        const transactions = await Transaction.find({ wallet: wallet._id }).sort({ createdAt: -1 });

        res.json({
            balance: wallet.balance,
            transactions,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Request withdrawal
// @route   POST /api/wallet/withdraw
// @access  Private (Vendor)
const requestWithdrawal = async (req, res) => {
    try {
        const { amount } = req.body;
        const wallet = await Wallet.findOne({ user: req.user.id });

        if (!wallet) {
            return res.status(404).json({ message: 'Wallet not found' });
        }

        if (wallet.balance < amount) {
            return res.status(400).json({ message: 'Insufficient funds' });
        }

        // Create pending debit transaction
        // We deduct balance immediately or wait for approval? 
        // Usually deduct immediately to prevent double spending, refund if rejected.
        wallet.balance -= amount;
        await wallet.save();

        const transaction = await Transaction.create({
            wallet: wallet._id,
            type: 'debit',
            amount,
            description: 'Withdrawal Request',
            status: 'pending',
        });

        res.json(transaction);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all wallets (Admin)
// @route   GET /api/wallet/admin
// @access  Private (Admin)
const getAllWallets = async (req, res) => {
    try {
        const wallets = await Wallet.find().populate('user', 'name email businessDetails');
        res.json(wallets);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get pending withdrawals (Admin)
// @route   GET /api/wallet/withdrawals
// @access  Private (Admin)
const getPendingWithdrawals = async (req, res) => {
    try {
        const transactions = await Transaction.find({ type: 'debit', status: 'pending' })
            .populate({
                path: 'wallet',
                populate: { path: 'user', select: 'name email' }
            })
            .sort({ createdAt: 1 });
        res.json(transactions);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Process withdrawal (Admin)
// @route   PUT /api/wallet/withdrawals/:id
// @access  Private (Admin)
const processWithdrawal = async (req, res) => {
    try {
        const { status } = req.body; // 'completed' or 'failed' (rejected)
        const transaction = await Transaction.findById(req.params.id);

        if (!transaction) {
            return res.status(404).json({ message: 'Transaction not found' });
        }

        if (transaction.status !== 'pending') {
            return res.status(400).json({ message: 'Transaction already processed' });
        }

        transaction.status = status;
        await transaction.save();

        if (status === 'failed') {
            // Refund balance
            const wallet = await Wallet.findById(transaction.wallet);
            wallet.balance += transaction.amount;
            await wallet.save();
        }

        res.json(transaction);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getMyWallet,
    requestWithdrawal,
    getAllWallets,
    getPendingWithdrawals,
    processWithdrawal,
};
