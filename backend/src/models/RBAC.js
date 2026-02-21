const mongoose = require('mongoose');

const permissionSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },
    resource: {
        type: String,
        required: true
    },
    action: {
        type: String,
        enum: ['create', 'read', 'update', 'delete', 'approve', 'export', 'manage'],
        required: true
    },
    description: String
}, {
    timestamps: true
});

const roleSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },
    description: String,
    permissions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Permission'
    }],
    isSystem: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

const approvalWorkflowSchema = new mongoose.Schema({
    name: String,
    resource: String,
    rules: [{
        condition: {
            field: String,
            operator: String,
            value: mongoose.Schema.Types.Mixed
        },
        approvers: [{
            role: String,
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            minApprovals: Number
        }],
        sequence: Number
    }],
    active: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

const approvalRequestSchema = new mongoose.Schema({
    workflow: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ApprovalWorkflow'
    },
    resource: String,
    resourceId: mongoose.Schema.Types.ObjectId,
    resourceData: mongoose.Schema.Types.Mixed,
    requester: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    currentStep: Number,
    approvals: [{
        approver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected'],
            default: 'pending'
        },
        comment: String,
        timestamp: Date
    }],
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'cancelled'],
        default: 'pending'
    },
    finalDecision: Date
}, {
    timestamps: true
});

const Permission = mongoose.model('Permission', permissionSchema);
const Role = mongoose.model('Role', roleSchema);
const ApprovalWorkflow = mongoose.model('ApprovalWorkflow', approvalWorkflowSchema);
const ApprovalRequest = mongoose.model('ApprovalRequest', approvalRequestSchema);

module.exports = { Permission, Role, ApprovalWorkflow, ApprovalRequest };
