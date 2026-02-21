const { Permission, Role } = require('../models/RBAC');

const checkPermission = (resource, action) => {
    return async (req, res, next) => {
        try {
            const userRole = await Role.findOne({ name: req.user.role }).populate('permissions');

            if (!userRole) {
                return res.status(403).json({ message: 'Role not found' });
            }

            const hasPermission = userRole.permissions.some(
                permission => permission.resource === resource && permission.action === action
            );

            if (!hasPermission && req.user.role !== 'admin') {
                return res.status(403).json({ message: 'Insufficient permissions' });
            }

            next();
        } catch (error) {
            res.status(500).json({ message: 'Permission check failed', error: error.message });
        }
    };
};

module.exports = { checkPermission };
