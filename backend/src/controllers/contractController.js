const Contract = require('../models/Contract');
const AuditLog = require('../models/AuditLog');

// @desc    Create contract
// @route   POST /api/contracts
// @access  Private (Admin/Buyer)
const createContract = async (req, res) => {
    try {
        const contract = await Contract.create(req.body);

        await AuditLog.log({
            entity: 'contract',
            entityId: contract._id,
            action: 'create',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Created contract: ${contract.contractNumber}`,
            severity: 'high',
            compliance: { requiresReview: true, financial: true }
        });

        res.status(201).json(contract);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get contracts
// @route   GET /api/contracts
// @access  Private
const getContracts = async (req, res) => {
    try {
        let query = {};

        if (req.user.role === 'customer') {
            query.buyer = req.user.id;
        } else if (req.user.role === 'vendor') {
            query.vendor = req.user.id;
        }

        const contracts = await Contract.find(query)
            .populate('buyer', 'name email')
            .populate('vendor', 'name businessDetails')
            .sort({ createdAt: -1 });

        res.json(contracts);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get contract by ID
// @route   GET /api/contracts/:id
// @access  Private
const getContractById = async (req, res) => {
    try {
        const contract = await Contract.findById(req.params.id)
            .populate('buyer', 'name email')
            .populate('vendor', 'name businessDetails')
            .populate('documents.uploadedBy', 'name')
            .populate('signatures.party', 'name email')
            .populate('versions.changedBy', 'name');

        if (!contract) {
            return res.status(404).json({ message: 'Contract not found' });
        }

        // Check permissions
        if (req.user.role === 'customer' && contract.buyer.toString() !== req.user.id) {
            return res.status(401).json({ message: 'Not authorized' });
        }
        if (req.user.role === 'vendor' && contract.vendor.toString() !== req.user.id) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        res.json(contract);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update contract
// @route   PUT /api/contracts/:id
// @access  Private (Admin/Authorized parties)
const updateContract = async (req, res) => {
    try {
        const contract = await Contract.findById(req.params.id);

        if (!contract) {
            return res.status(404).json({ message: 'Contract not found' });
        }

        // Check permissions
        const isAuthorized = req.user.role === 'admin' ||
            contract.buyer.toString() === req.user.id ||
            contract.vendor.toString() === req.user.id;

        if (!isAuthorized) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        const oldContract = contract.toObject();

        // Create new version
        contract.versions.push({
            versionNumber: (contract.versions.length || 0) + 1,
            changedBy: req.user.id,
            changedAt: new Date(),
            changes: req.body.changeDescription || 'Contract updated',
            documentUrl: oldContract.documents[0]?.url
        });

        Object.assign(contract, req.body);
        await contract.save();

        await AuditLog.log({
            entity: 'contract',
            entityId: contract._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            changes: {
                before: oldContract,
                after: contract.toObject()
            },
            description: `Updated contract: ${contract.contractNumber}`,
            severity: 'high',
            compliance: { requiresReview: true, financial: true }
        });

        res.json(contract);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Sign contract
// @route   POST /api/contracts/:id/sign
// @access  Private
const signContract = async (req, res) => {
    try {
        const contract = await Contract.findById(req.params.id);

        if (!contract) {
            return res.status(404).json({ message: 'Contract not found' });
        }

        // Check if user is authorized to sign
        const isParty = contract.buyer.toString() === req.user.id ||
            contract.vendor.toString() === req.user.id;

        if (!isParty) {
            return res.status(401).json({ message: 'Not authorized to sign this contract' });
        }

        // Check if already signed
        const alreadySigned = contract.signatures.some(s =>
            s.party.toString() === req.user.id
        );

        if (alreadySigned) {
            return res.status(400).json({ message: 'You have already signed this contract' });
        }

        contract.signatures.push({
            party: req.user.id,
            role: req.user.role,
            signedAt: new Date(),
            ipAddress: req.ip,
            method: req.body.method || 'e-signature'
        });

        // If both parties signed, activate contract
        if (contract.signatures.length >= 2) {
            contract.status = 'active';
        }

        await contract.save();

        await AuditLog.log({
            entity: 'contract',
            entityId: contract._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Signed contract: ${contract.contractNumber}`,
            severity: 'critical',
            compliance: { requiresReview: true, financial: true }
        });

        res.json(contract);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Check renewal reminders
// @route   GET /api/contracts/renewals
// @access  Private
const getContractRenewals = async (req, res) => {
    try {
        const now = new Date();
        const ninetyDaysFromNow = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

        let query = {
            status: 'active',
            expirationDate: { $lte: ninetyDaysFromNow }
        };

        if (req.user.role === 'customer') {
            query.buyer = req.user.id;
        } else if (req.user.role === 'vendor') {
            query.vendor = req.user.id;
        }

        const contracts = await Contract.find(query)
            .populate('buyer', 'name email')
            .populate('vendor', 'name businessDetails')
            .sort({ expirationDate: 1 });

        const renewals = contracts.map(contract => {
            const daysUntilExpiration = Math.ceil(
                (contract.expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
            );

            return {
                contract,
                daysUntilExpiration,
                urgency: daysUntilExpiration <= 30 ? 'critical' :
                    daysUntilExpiration <= 60 ? 'high' : 'medium'
            };
        });

        res.json(renewals);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Terminate contract
// @route   PUT /api/contracts/:id/terminate
// @access  Private (Admin/Authorized parties)
const terminateContract = async (req, res) => {
    try {
        const contract = await Contract.findById(req.params.id);

        if (!contract) {
            return res.status(404).json({ message: 'Contract not found' });
        }

        const isAuthorized = req.user.role === 'admin' ||
            contract.buyer.toString() === req.user.id ||
            contract.vendor.toString() === req.user.id;

        if (!isAuthorized) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        contract.status = 'terminated';
        await contract.save();

        await AuditLog.log({
            entity: 'contract',
            entityId: contract._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Terminated contract: ${contract.contractNumber}`,
            severity: 'critical',
            compliance: { requiresReview: true, financial: true }
        });

        res.json(contract);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    createContract,
    getContracts,
    getContractById,
    updateContract,
    signContract,
    getContractRenewals,
    terminateContract
};
