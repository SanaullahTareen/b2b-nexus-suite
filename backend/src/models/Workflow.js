const mongoose = require('mongoose');

const workflowSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    description: String,
    category: {
        type: String,
        enum: ['approval', 'notification', 'automation', 'escalation', 'integration', 'custom'],
        required: true
    },
    active: {
        type: Boolean,
        default: true
    },
    trigger: {
        type: {
            type: String,
            enum: ['manual', 'schedule', 'event', 'webhook', 'condition'],
            required: true
        },
        event: String, // e.g., 'order.created', 'invoice.overdue'
        schedule: {
            frequency: String, // 'daily', 'weekly', 'monthly'
            time: String,
            dayOfWeek: Number,
            dayOfMonth: Number
        },
        conditions: [{
            field: String,
            operator: {
                type: String,
                enum: ['equals', 'not_equals', 'greater_than', 'less_than', 'contains', 'in', 'not_in', 'exists']
            },
            value: mongoose.Schema.Types.Mixed
        }]
    },
    actions: [{
        id: String,
        type: {
            type: String,
            enum: ['send_email', 'send_notification', 'create_task', 'update_field', 'call_webhook', 'approve', 'reject', 'escalate', 'assign', 'wait', 'condition', 'loop'],
            required: true
        },
        order: Number,
        config: mongoose.Schema.Types.Mixed,
        // For conditional logic
        conditions: [{
            field: String,
            operator: String,
            value: mongoose.Schema.Types.Mixed
        }],
        // Actions to run if conditions met (for IF/THEN logic)
        thenActions: [String], // IDs of actions
        elseActions: [String], // IDs of actions
        // Delay before execution
        delay: {
            value: Number,
            unit: {
                type: String,
                enum: ['minutes', 'hours', 'days']
            }
        }
    }],
    approvalChain: [{
        step: Number,
        name: String,
        type: {
            type: String,
            enum: ['single', 'all', 'any', 'majority']
        },
        approvers: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }],
        roles: [String], // Alternative to specific users
        timeout: {
            value: Number,
            unit: String
        },
        onTimeout: {
            type: String,
            enum: ['escalate', 'auto_approve', 'auto_reject', 'notify']
        },
        escalateTo: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }]
    }],
    escalationMatrix: [{
        level: Number,
        condition: String,
        triggerAfter: {
            value: Number,
            unit: String
        },
        escalateTo: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }],
        actions: [String] // IDs of actions to execute
    }],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    version: {
        type: Number,
        default: 1
    },
    publishedAt: Date,
    metadata: mongoose.Schema.Types.Mixed,
    statistics: {
        timesExecuted: {
            type: Number,
            default: 0
        },
        successCount: {
            type: Number,
            default: 0
        },
        failureCount: {
            type: Number,
            default: 0
        },
        avgExecutionTime: Number,
        lastExecuted: Date
    }
}, {
    timestamps: true
});

workflowSchema.index({ active: 1, 'trigger.event': 1 });
workflowSchema.index({ createdBy: 1 });

const workflowExecutionSchema = new mongoose.Schema({
    workflow: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Workflow',
        required: true
    },
    triggeredBy: {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        system: Boolean
    },
    triggerData: mongoose.Schema.Types.Mixed,
    status: {
        type: String,
        enum: ['running', 'completed', 'failed', 'paused', 'cancelled'],
        default: 'running'
    },
    startTime: {
        type: Date,
        default: Date.now
    },
    endTime: Date,
    duration: Number, // milliseconds
    currentStep: {
        actionId: String,
        status: String
    },
    steps: [{
        actionId: String,
        actionType: String,
        status: {
            type: String,
            enum: ['pending', 'running', 'completed', 'failed', 'skipped']
        },
        startTime: Date,
        endTime: Date,
        duration: Number,
        input: mongoose.Schema.Types.Mixed,
        output: mongoose.Schema.Types.Mixed,
        error: String,
        retryCount: {
            type: Number,
            default: 0
        }
    }],
    approvals: [{
        step: Number,
        approver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected']
        },
        comments: String,
        respondedAt: Date
    }],
    variables: mongoose.Schema.Types.Mixed, // Store workflow variables
    logs: [{
        timestamp: {
            type: Date,
            default: Date.now
        },
        level: {
            type: String,
            enum: ['info', 'warning', 'error', 'debug']
        },
        message: String,
        data: mongoose.Schema.Types.Mixed
    }],
    errorDetails: {
        message: String,
        stack: String,
        failedAction: String
    }
}, {
    timestamps: true
});

workflowExecutionSchema.index({ workflow: 1, createdAt: -1 });
workflowExecutionSchema.index({ status: 1 });
workflowExecutionSchema.index({ 'triggeredBy.user': 1 });

const workflowTemplateSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    description: String,
    category: String,
    icon: String,
    tags: [String],
    template: {
        trigger: mongoose.Schema.Types.Mixed,
        actions: [mongoose.Schema.Types.Mixed],
        approvalChain: [mongoose.Schema.Types.Mixed]
    },
    usageCount: {
        type: Number,
        default: 0
    },
    rating: {
        average: Number,
        count: Number
    },
    isPublic: {
        type: Boolean,
        default: false
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

const Workflow = mongoose.model('Workflow', workflowSchema);
const WorkflowExecution = mongoose.model('WorkflowExecution', workflowExecutionSchema);
const WorkflowTemplate = mongoose.model('WorkflowTemplate', workflowTemplateSchema);

module.exports = { Workflow, WorkflowExecution, WorkflowTemplate };
