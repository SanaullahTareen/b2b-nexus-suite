const PricingRule = require('../models/PricingRule');
const Product = require('../models/Product');
const AuditLog = require('../models/AuditLog');

// @desc    Create new pricing rule
// @route   POST /api/pricing/rules
// @access  Private (Vendor/Admin)
const createPricingRule = async (req, res) => {
    try {
        const pricingRule = await PricingRule.create({
            ...req.body,
            vendor: req.user.role === 'vendor' ? req.user.id : req.body.vendor,
            'metadata.createdBy': req.user.id
        });

        await AuditLog.log({
            entity: 'pricing',
            entityId: pricingRule._id,
            action: 'create',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Created pricing rule: ${pricingRule.name}`,
            severity: 'medium'
        });

        res.status(201).json(pricingRule);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get pricing rules
// @route   GET /api/pricing/rules
// @access  Private
const getPricingRules = async (req, res) => {
    try {
        let query = {};

        if (req.user.role === 'vendor') {
            query.vendor = req.user.id;
        } else if (req.user.role === 'customer') {
            // Customers see rules that apply to them
            query = {
                $or: [
                    { 'customerRules.customer': req.user.id },
                    { isActive: true }
                ]
            };
        }

        const rules = await PricingRule.find(query)
            .populate('vendor', 'name businessDetails')
            .populate('product', 'name category')
            .sort({ priority: -1, createdAt: -1 });

        res.json(rules);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Calculate price for product
// @route   POST /api/pricing/calculate
// @access  Private
const calculatePrice = async (req, res) => {
    try {
        const { productId, quantity, customerId } = req.body;

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        // Find applicable pricing rules
        const rules = await PricingRule.find({
            isActive: true,
            $or: [
                { product: productId },
                { category: product.category },
                { 'customerRules.customer': customerId }
            ]
        }).sort({ priority: -1 });

        let basePrice = product.priceTiers?.[0]?.price || product.price || 0;
        let finalPrice = basePrice;
        let appliedRules = [];
        let requiresApproval = false;

        // Apply each rule in priority order
        for (const rule of rules) {
            const result = rule.calculatePrice(basePrice, quantity, customerId, finalPrice * quantity);
            if (result) {
                finalPrice = result.finalPrice;
                appliedRules = appliedRules.concat(result.appliedDiscounts);
                if (result.requiresApproval) {
                    requiresApproval = true;
                }
            }
        }

        const response = {
            productId,
            productName: product.name,
            quantity,
            basePrice,
            finalPrice,
            totalPrice: finalPrice * quantity,
            appliedRules,
            requiresApproval,
            savings: (basePrice - finalPrice) * quantity,
            savingsPercent: ((basePrice - finalPrice) / basePrice * 100).toFixed(2)
        };

        res.json(response);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update pricing rule
// @route   PUT /api/pricing/rules/:id
// @access  Private (Vendor/Admin)
const updatePricingRule = async (req, res) => {
    try {
        const rule = await PricingRule.findById(req.params.id);

        if (!rule) {
            return res.status(404).json({ message: 'Pricing rule not found' });
        }

        // Check permissions
        if (req.user.role === 'vendor' && rule.vendor.toString() !== req.user.id) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        const oldRule = rule.toObject();
        Object.assign(rule, req.body);
        rule.metadata.lastModifiedBy = req.user.id;

        await rule.save();

        await AuditLog.log({
            entity: 'pricing',
            entityId: rule._id,
            action: 'update',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            changes: {
                before: oldRule,
                after: rule.toObject()
            },
            description: `Updated pricing rule: ${rule.name}`,
            severity: 'high'
        });

        res.json(rule);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Approve pricing rule
// @route   PUT /api/pricing/rules/:id/approve
// @access  Private (Admin/Manager)
const approvePricingRule = async (req, res) => {
    try {
        const rule = await PricingRule.findById(req.params.id);

        if (!rule) {
            return res.status(404).json({ message: 'Pricing rule not found' });
        }

        if (!rule.approvalWorkflow?.required) {
            return res.status(400).json({ message: 'This rule does not require approval' });
        }

        const { action, notes } = req.body; // 'approve' or 'reject'

        rule.approvalWorkflow.approvalHistory.push({
            approver: req.user.id,
            action,
            timestamp: new Date(),
            notes
        });

        if (action === 'approve') {
            rule.approvalWorkflow.approvalStatus = 'approved';
            rule.isActive = true;
        } else {
            rule.approvalWorkflow.approvalStatus = 'rejected';
            rule.isActive = false;
        }

        await rule.save();

        await AuditLog.log({
            entity: 'pricing',
            entityId: rule._id,
            action: action,
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `${action === 'approve' ? 'Approved' : 'Rejected'} pricing rule: ${rule.name}`,
            severity: 'high',
            compliance: { requiresReview: true, financial: true }
        });

        res.json(rule);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Delete pricing rule
// @route   DELETE /api/pricing/rules/:id
// @access  Private (Vendor/Admin)
const deletePricingRule = async (req, res) => {
    try {
        const rule = await PricingRule.findById(req.params.id);

        if (!rule) {
            return res.status(404).json({ message: 'Pricing rule not found' });
        }

        if (req.user.role === 'vendor' && rule.vendor.toString() !== req.user.id) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        await rule.deleteOne();

        await AuditLog.log({
            entity: 'pricing',
            entityId: rule._id,
            action: 'delete',
            actor: req.user.id,
            actorRole: req.user.role,
            actorIp: req.ip,
            description: `Deleted pricing rule: ${rule.name}`,
            severity: 'high'
        });

        res.json({ message: 'Pricing rule removed' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    createPricingRule,
    getPricingRules,
    calculatePrice,
    updatePricingRule,
    approvePricingRule,
    deletePricingRule
};
