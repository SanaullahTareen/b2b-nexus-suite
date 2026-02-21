const { FeatureFlag, SystemPolicy, MaintenanceMode, SystemHealth } = require('../models/System');

// Feature Flags

exports.getAllFeatureFlags = async (req, res) => {
    try {
        const flags = await FeatureFlag.find().sort('key');
        res.json(flags);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch feature flags', error: error.message });
    }
};

exports.createFeatureFlag = async (req, res) => {
    try {
        const flag = new FeatureFlag({
            ...req.body,
            createdBy: req.user.userId
        });
        await flag.save();
        res.status(201).json(flag);
    } catch (error) {
        res.status(400).json({ message: 'Failed to create feature flag', error: error.message });
    }
};

exports.updateFeatureFlag = async (req, res) => {
    try {
        const flag = await FeatureFlag.findByIdAndUpdate(
            req.params.id,
            {
                ...req.body,
                lastModifiedBy: req.user.userId
            },
            { new: true, runValidators: true }
        );

        if (!flag) {
            return res.status(404).json({ message: 'Feature flag not found' });
        }

        res.json(flag);
    } catch (error) {
        res.status(400).json({ message: 'Failed to update feature flag', error: error.message });
    }
};

exports.deleteFeatureFlag = async (req, res) => {
    try {
        const flag = await FeatureFlag.findByIdAndDelete(req.params.id);
        if (!flag) {
            return res.status(404).json({ message: 'Feature flag not found' });
        }
        res.json({ message: 'Feature flag deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to delete feature flag', error: error.message });
    }
};

exports.checkFeatureFlag = async (req, res) => {
    try {
        const { key } = req.params;
        const flag = await FeatureFlag.findOne({ key });

        if (!flag) {
            return res.json({ enabled: false });
        }

        // Check if enabled globally
        if (!flag.enabled) {
            return res.json({ enabled: false });
        }

        // Check targeting rules
        const user = req.user;

        // User-specific
        if (flag.targeting.users?.length > 0) {
            if (flag.targeting.users.includes(user.userId)) {
                return res.json({ enabled: true });
            }
        }

        // Role-specific
        if (flag.targeting.roles?.length > 0) {
            if (flag.targeting.roles.includes(user.role)) {
                return res.json({ enabled: true });
            }
        }

        // Percentage rollout
        if (flag.targeting.percentage) {
            const hash = user.userId.toString().split('').reduce((a, b) => {
                a = ((a << 5) - a) + b.charCodeAt(0);
                return a & a;
            }, 0);
            const userPercentage = Math.abs(hash % 100);

            if (userPercentage < flag.targeting.percentage) {
                return res.json({ enabled: true });
            }
        }

        res.json({ enabled: flag.enabled && flag.targeting.users?.length === 0 && flag.targeting.roles?.length === 0 });
    } catch (error) {
        res.status(500).json({ message: 'Failed to check feature flag', error: error.message });
    }
};

// System Policies

exports.getAllPolicies = async (req, res) => {
    try {
        const { category } = req.query;
        const query = {};
        if (category) query.category = category;

        const policies = await SystemPolicy.find(query).sort('category key');
        res.json(policies);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch policies', error: error.message });
    }
};

exports.getPolicy = async (req, res) => {
    try {
        const policy = await SystemPolicy.findOne({ key: req.params.key });
        if (!policy) {
            return res.status(404).json({ message: 'Policy not found' });
        }
        res.json(policy);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch policy', error: error.message });
    }
};

exports.createPolicy = async (req, res) => {
    try {
        const policy = new SystemPolicy({
            ...req.body,
            lastModifiedBy: req.user.userId
        });
        await policy.save();
        res.status(201).json(policy);
    } catch (error) {
        res.status(400).json({ message: 'Failed to create policy', error: error.message });
    }
};

exports.updatePolicy = async (req, res) => {
    try {
        const policy = await SystemPolicy.findOne({ key: req.params.key });

        if (!policy) {
            return res.status(404).json({ message: 'Policy not found' });
        }

        Object.assign(policy, req.body);
        policy.lastModifiedBy = req.user.userId;

        if (policy.requiresApproval && !policy.approved) {
            policy.approved = false;
        }

        await policy.save();
        res.json(policy);
    } catch (error) {
        res.status(400).json({ message: 'Failed to update policy', error: error.message });
    }
};

exports.approvePolicy = async (req, res) => {
    try {
        const policy = await SystemPolicy.findOne({ key: req.params.key });

        if (!policy) {
            return res.status(404).json({ message: 'Policy not found' });
        }

        policy.approved = true;
        policy.approvedBy = req.user.userId;
        policy.approvalDate = new Date();

        await policy.save();
        res.json(policy);
    } catch (error) {
        res.status(400).json({ message: 'Failed to approve policy', error: error.message });
    }
};

// Maintenance Mode

exports.getMaintenanceMode = async (req, res) => {
    try {
        let maintenance = await MaintenanceMode.findOne().sort('-createdAt');

        if (!maintenance) {
            maintenance = new MaintenanceMode();
            await maintenance.save();
        }

        res.json(maintenance);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch maintenance mode', error: error.message });
    }
};

exports.updateMaintenanceMode = async (req, res) => {
    try {
        let maintenance = await MaintenanceMode.findOne().sort('-createdAt');

        if (!maintenance) {
            maintenance = new MaintenanceMode();
        }

        Object.assign(maintenance, req.body);

        if (req.body.enabled) {
            maintenance.enabledBy = req.user.userId;
            maintenance.enabledAt = new Date();
        } else {
            maintenance.disabledAt = new Date();
        }

        await maintenance.save();
        res.json(maintenance);
    } catch (error) {
        res.status(400).json({ message: 'Failed to update maintenance mode', error: error.message });
    }
};

// System Health

exports.getSystemHealth = async (req, res) => {
    try {
        const latestHealth = await SystemHealth.findOne().sort('-timestamp');

        if (!latestHealth) {
            return res.json({
                status: 'unknown',
                message: 'No health data available'
            });
        }

        res.json(latestHealth);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch system health', error: error.message });
    }
};

exports.getSystemHealthHistory = async (req, res) => {
    try {
        const { hours = 24 } = req.query;
        const since = new Date(Date.now() - hours * 60 * 60 * 1000);

        const history = await SystemHealth.find({
            timestamp: { $gte: since }
        }).sort('timestamp');

        res.json(history);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch health history', error: error.message });
    }
};

exports.recordSystemHealth = async (req, res) => {
    try {
        // This would typically be called by a monitoring service
        const health = new SystemHealth(req.body);
        await health.save();
        res.status(201).json(health);
    } catch (error) {
        res.status(400).json({ message: 'Failed to record health data', error: error.message });
    }
};

// System metrics
exports.getSystemMetrics = async (req, res) => {
    try {
        const User = require('../models/User');
        const Order = require('../models/Order');
        const Product = require('../models/Product');
        const { Invoice } = require('../models/Invoice');

        const [
            totalUsers,
            totalOrders,
            totalProducts,
            totalInvoices,
            activeUsers,
            pendingOrders
        ] = await Promise.all([
            User.countDocuments(),
            Order.countDocuments(),
            Product.countDocuments(),
            Invoice.countDocuments(),
            User.countDocuments({ lastLogin: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
            Order.countDocuments({ status: 'pending' })
        ]);

        res.json({
            users: {
                total: totalUsers,
                active24h: activeUsers
            },
            orders: {
                total: totalOrders,
                pending: pendingOrders
            },
            products: {
                total: totalProducts
            },
            invoices: {
                total: totalInvoices
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch system metrics', error: error.message });
    }
};
