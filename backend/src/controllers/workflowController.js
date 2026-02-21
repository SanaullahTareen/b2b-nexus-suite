const { Workflow, WorkflowExecution, WorkflowTemplate } = require('../models/Workflow');
const workflowEngine = require('../services/workflowEngineService');

// Create workflow
exports.createWorkflow = async (req, res) => {
    try {
        const workflow = new Workflow({
            ...req.body,
            createdBy: req.user.id
        });

        await workflow.save();

        res.status(201).json({
            success: true,
            message: 'Workflow created successfully',
            data: workflow
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to create workflow',
            error: error.message
        });
    }
};

// Get all workflows
exports.getWorkflows = async (req, res) => {
    try {
        const { category, active } = req.query;
        const query = {};

        if (category) query.category = category;
        if (active !== undefined) query.active = active === 'true';

        const workflows = await Workflow.find(query)
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: workflows.length,
            data: workflows
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch workflows',
            error: error.message
        });
    }
};

// Get workflow by ID
exports.getWorkflowById = async (req, res) => {
    try {
        const workflow = await Workflow.findById(req.params.id)
            .populate('createdBy', 'name email')
            .populate('approvalChain.approvers', 'name email')
            .populate('escalationMatrix.escalateTo', 'name email');

        if (!workflow) {
            return res.status(404).json({
                success: false,
                message: 'Workflow not found'
            });
        }

        res.json({
            success: true,
            data: workflow
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch workflow',
            error: error.message
        });
    }
};

// Update workflow
exports.updateWorkflow = async (req, res) => {
    try {
        const workflow = await Workflow.findById(req.params.id);
        if (!workflow) {
            return res.status(404).json({
                success: false,
                message: 'Workflow not found'
            });
        }

        Object.assign(workflow, req.body);
        workflow.version += 1;
        await workflow.save();

        res.json({
            success: true,
            message: 'Workflow updated successfully',
            data: workflow
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to update workflow',
            error: error.message
        });
    }
};

// Delete workflow
exports.deleteWorkflow = async (req, res) => {
    try {
        const workflow = await Workflow.findByIdAndDelete(req.params.id);

        if (!workflow) {
            return res.status(404).json({
                success: false,
                message: 'Workflow not found'
            });
        }

        res.json({
            success: true,
            message: 'Workflow deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to delete workflow',
            error: error.message
        });
    }
};

// Execute workflow
exports.executeWorkflow = async (req, res) => {
    try {
        const { workflowId, triggerData } = req.body;

        const execution = await workflowEngine.executeWorkflow(
            workflowId,
            triggerData,
            req.user.id
        );

        res.status(201).json({
            success: true,
            message: 'Workflow execution started',
            data: execution
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to execute workflow',
            error: error.message
        });
    }
};

// Get workflow executions
exports.getExecutions = async (req, res) => {
    try {
        const { workflowId, status } = req.query;
        const query = {};

        if (workflowId) query.workflow = workflowId;
        if (status) query.status = status;

        const executions = await WorkflowExecution.find(query)
            .populate('workflow', 'name')
            .populate('triggeredBy.user', 'name email')
            .sort({ createdAt: -1 })
            .limit(100);

        res.json({
            success: true,
            count: executions.length,
            data: executions
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch executions',
            error: error.message
        });
    }
};

// Get execution by ID
exports.getExecutionById = async (req, res) => {
    try {
        const execution = await WorkflowExecution.findById(req.params.id)
            .populate('workflow')
            .populate('triggeredBy.user', 'name email')
            .populate('approvals.approver', 'name email');

        if (!execution) {
            return res.status(404).json({
                success: false,
                message: 'Execution not found'
            });
        }

        res.json({
            success: true,
            data: execution
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch execution',
            error: error.message
        });
    }
};

// Approve workflow execution
exports.approveExecution = async (req, res) => {
    try {
        const { executionId } = req.params;
        const { comments } = req.body;

        const execution = await workflowEngine.approveWorkflow(
            executionId,
            req.user.id,
            comments
        );

        res.json({
            success: true,
            message: 'Workflow approved',
            data: execution
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to approve workflow',
            error: error.message
        });
    }
};

// Reject workflow execution
exports.rejectExecution = async (req, res) => {
    try {
        const execution = await WorkflowExecution.findById(req.params.executionId);
        if (!execution) {
            return res.status(404).json({
                success: false,
                message: 'Execution not found'
            });
        }

        execution.approvals.push({
            approver: req.user.id,
            status: 'rejected',
            comments: req.body.comments,
            respondedAt: new Date()
        });

        execution.status = 'failed';
        execution.endTime = new Date();
        await execution.save();

        res.json({
            success: true,
            message: 'Workflow rejected'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to reject workflow',
            error: error.message
        });
    }
};

// Cancel workflow execution
exports.cancelExecution = async (req, res) => {
    try {
        const execution = await WorkflowExecution.findById(req.params.executionId);
        if (!execution) {
            return res.status(404).json({
                success: false,
                message: 'Execution not found'
            });
        }

        execution.status = 'cancelled';
        execution.endTime = new Date();
        await execution.save();

        res.json({
            success: true,
            message: 'Workflow execution cancelled'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to cancel execution',
            error: error.message
        });
    }
};

// Get workflow statistics
exports.getWorkflowStats = async (req, res) => {
    try {
        const { workflowId } = req.params;
        const stats = await workflowEngine.getWorkflowStats(workflowId);

        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch statistics',
            error: error.message
        });
    }
};

// Get workflow templates
exports.getTemplates = async (req, res) => {
    try {
        const { category } = req.query;
        const query = { isPublic: true };

        if (category) query.category = category;

        const templates = await WorkflowTemplate.find(query)
            .populate('createdBy', 'name')
            .sort({ usageCount: -1 });

        res.json({
            success: true,
            count: templates.length,
            data: templates
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch templates',
            error: error.message
        });
    }
};

// Create workflow from template
exports.createFromTemplate = async (req, res) => {
    try {
        const template = await WorkflowTemplate.findById(req.params.templateId);
        if (!template) {
            return res.status(404).json({
                success: false,
                message: 'Template not found'
            });
        }

        const workflow = new Workflow({
            ...template.template,
            name: req.body.name || template.name,
            description: req.body.description || template.description,
            category: template.category,
            createdBy: req.user.id
        });

        await workflow.save();

        // Update template usage count
        template.usageCount++;
        await template.save();

        res.status(201).json({
            success: true,
            message: 'Workflow created from template',
            data: workflow
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to create workflow from template',
            error: error.message
        });
    }
};

// Publish workflow
exports.publishWorkflow = async (req, res) => {
    try {
        const workflow = await Workflow.findById(req.params.id);
        if (!workflow) {
            return res.status(404).json({
                success: false,
                message: 'Workflow not found'
            });
        }

        workflow.active = true;
        workflow.publishedAt = new Date();
        await workflow.save();

        res.json({
            success: true,
            message: 'Workflow published successfully',
            data: workflow
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to publish workflow',
            error: error.message
        });
    }
};
