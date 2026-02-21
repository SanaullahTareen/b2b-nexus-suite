const { Workflow, WorkflowExecution } = require('../models/Workflow');
const User = require('../models/User');
const notificationService = require('../utils/notificationService');

class WorkflowEngineService {

    // Execute a workflow
    async executeWorkflow(workflowId, triggerData, userId) {
        try {
            const workflow = await Workflow.findById(workflowId);
            if (!workflow || !workflow.active) {
                throw new Error('Workflow not found or inactive');
            }

            // Create execution record
            const execution = new WorkflowExecution({
                workflow: workflowId,
                triggeredBy: {
                    user: userId,
                    system: !userId
                },
                triggerData,
                status: 'running',
                variables: {}
            });

            await execution.save();

            // Update workflow statistics
            workflow.statistics.timesExecuted++;
            workflow.statistics.lastExecuted = new Date();
            await workflow.save();

            // Execute actions sequentially
            try {
                await this.executeActions(workflow, execution);

                execution.status = 'completed';
                execution.endTime = new Date();
                execution.duration = execution.endTime - execution.startTime;

                workflow.statistics.successCount++;

            } catch (error) {
                execution.status = 'failed';
                execution.endTime = new Date();
                execution.duration = execution.endTime - execution.startTime;
                execution.errorDetails = {
                    message: error.message,
                    stack: error.stack
                };

                workflow.statistics.failureCount++;

                // Log error
                execution.logs.push({
                    level: 'error',
                    message: 'Workflow execution failed',
                    data: { error: error.message }
                });
            }

            await execution.save();
            await workflow.save();

            return execution;
        } catch (error) {
            console.error('Workflow execution error:', error);
            throw error;
        }
    }

    // Execute workflow actions
    async executeActions(workflow, execution) {
        const sortedActions = workflow.actions.sort((a, b) => a.order - b.order);

        for (const action of sortedActions) {
            // Check if action should be executed based on conditions
            if (action.conditions && action.conditions.length > 0) {
                const conditionsMet = this.evaluateConditions(action.conditions, execution.variables);
                if (!conditionsMet) {
                    execution.steps.push({
                        actionId: action.id,
                        actionType: action.type,
                        status: 'skipped',
                        startTime: new Date(),
                        endTime: new Date()
                    });
                    continue;
                }
            }

            // Apply delay if specified
            if (action.delay) {
                const delayMs = this.calculateDelay(action.delay);
                await new Promise(resolve => setTimeout(resolve, delayMs));
            }

            const stepStart = new Date();
            const step = {
                actionId: action.id,
                actionType: action.type,
                status: 'running',
                startTime: stepStart,
                input: action.config
            };

            try {
                const result = await this.executeAction(action, execution);

                step.status = 'completed';
                step.output = result;
                step.endTime = new Date();
                step.duration = step.endTime - step.startTime;

                execution.logs.push({
                    level: 'info',
                    message: `Action ${action.type} completed successfully`,
                    data: { actionId: action.id }
                });

            } catch (error) {
                step.status = 'failed';
                step.error = error.message;
                step.endTime = new Date();
                step.duration = step.endTime - step.startTime;

                execution.logs.push({
                    level: 'error',
                    message: `Action ${action.type} failed`,
                    data: { actionId: action.id, error: error.message }
                });

                // Retry logic
                if (step.retryCount < 3) {
                    step.retryCount++;
                    await new Promise(resolve => setTimeout(resolve, 1000 * step.retryCount));
                    // Retry the action (simplified)
                } else {
                    throw error; // Fail the entire workflow
                }
            }

            execution.steps.push(step);
            execution.currentStep = {
                actionId: action.id,
                status: step.status
            };

            await execution.save();
        }
    }

    // Execute individual action
    async executeAction(action, execution) {
        switch (action.type) {
            case 'send_email':
                return await this.sendEmail(action.config, execution);

            case 'send_notification':
                return await this.sendNotification(action.config, execution);

            case 'create_task':
                return await this.createTask(action.config, execution);

            case 'update_field':
                return await this.updateField(action.config, execution);

            case 'call_webhook':
                return await this.callWebhook(action.config, execution);

            case 'approve':
                return await this.handleApproval(action.config, execution);

            case 'escalate':
                return await this.escalate(action.config, execution);

            case 'assign':
                return await this.assignTask(action.config, execution);

            case 'wait':
                return await this.wait(action.config);

            case 'condition':
                return await this.evaluateCondition(action.config, execution);

            default:
                throw new Error(`Unknown action type: ${action.type}`);
        }
    }

    // Action implementations
    async sendEmail(config, execution) {
        // Implementation would integrate with email service
        const { to, subject, body } = config;
        console.log(`Sending email to ${to}: ${subject}`);
        return { sent: true, to, subject };
    }

    async sendNotification(config, execution) {
        const { userId, type, title, message } = config;

        await notificationService.createNotification({
            user: userId,
            type: type || 'workflow',
            title,
            message,
            metadata: {
                workflowExecutionId: execution._id
            }
        });

        return { sent: true, userId };
    }

    async createTask(config, execution) {
        // Create a task in the system
        const { title, description, assignedTo, dueDate } = config;
        console.log(`Creating task: ${title} for ${assignedTo}`);
        return { created: true, title };
    }

    async updateField(config, execution) {
        const { model, recordId, field, value } = config;
        // Update a field in the database
        console.log(`Updating ${model}.${field} for ${recordId}`);
        return { updated: true, field, value };
    }

    async callWebhook(config, execution) {
        const { url, method, headers, body } = config;

        const fetch = require('node-fetch');
        const response = await fetch(url, {
            method: method || 'POST',
            headers: headers || { 'Content-Type': 'application/json' },
            body: JSON.stringify(body || {})
        });

        const data = await response.json();
        return { status: response.status, data };
    }

    async handleApproval(config, execution) {
        const { approvers, timeout } = config;

        // Send approval requests
        for (const approverId of approvers) {
            await this.sendNotification({
                userId: approverId,
                type: 'approval_request',
                title: 'Approval Required',
                message: `Workflow ${execution.workflow} requires your approval`
            }, execution);
        }

        execution.status = 'paused';
        await execution.save();

        return { approvalPending: true, approvers };
    }

    async escalate(config, execution) {
        const { escalateTo, reason } = config;

        for (const userId of escalateTo) {
            await this.sendNotification({
                userId,
                type: 'escalation',
                title: 'Workflow Escalated',
                message: reason || 'A workflow has been escalated to you'
            }, execution);
        }

        return { escalated: true, escalateTo };
    }

    async assignTask(config, execution) {
        const { taskId, assignTo } = config;

        await this.sendNotification({
            userId: assignTo,
            type: 'task_assigned',
            title: 'New Task Assigned',
            message: `Task ${taskId} has been assigned to you`
        }, execution);

        return { assigned: true, assignTo };
    }

    async wait(config) {
        const { duration, unit } = config;
        const ms = this.calculateDelay({ value: duration, unit });
        await new Promise(resolve => setTimeout(resolve, ms));
        return { waited: ms };
    }

    async evaluateCondition(config, execution) {
        const { conditions, thenActions, elseActions } = config;
        const conditionsMet = this.evaluateConditions(conditions, execution.variables);

        return {
            conditionsMet,
            nextActions: conditionsMet ? thenActions : elseActions
        };
    }

    // Helper: Evaluate conditions
    evaluateConditions(conditions, variables) {
        return conditions.every(condition => {
            const { field, operator, value } = condition;
            const fieldValue = variables[field];

            switch (operator) {
                case 'equals':
                    return fieldValue === value;
                case 'not_equals':
                    return fieldValue !== value;
                case 'greater_than':
                    return fieldValue > value;
                case 'less_than':
                    return fieldValue < value;
                case 'contains':
                    return String(fieldValue).includes(value);
                case 'in':
                    return Array.isArray(value) && value.includes(fieldValue);
                case 'not_in':
                    return Array.isArray(value) && !value.includes(fieldValue);
                case 'exists':
                    return fieldValue !== undefined && fieldValue !== null;
                default:
                    return false;
            }
        });
    }

    // Helper: Calculate delay in milliseconds
    calculateDelay(delay) {
        const { value, unit } = delay;
        const multipliers = {
            minutes: 60 * 1000,
            hours: 60 * 60 * 1000,
            days: 24 * 60 * 60 * 1000
        };
        return value * (multipliers[unit] || 1000);
    }

    // Check and execute scheduled workflows
    async checkScheduledWorkflows() {
        const workflows = await Workflow.find({
            active: true,
            'trigger.type': 'schedule'
        });

        for (const workflow of workflows) {
            const shouldExecute = this.shouldExecuteScheduledWorkflow(workflow);
            if (shouldExecute) {
                await this.executeWorkflow(workflow._id, {}, null);
            }
        }
    }

    shouldExecuteScheduledWorkflow(workflow) {
        const { schedule } = workflow.trigger;
        const now = new Date();

        // Check time
        if (schedule.time) {
            const [hours, minutes] = schedule.time.split(':');
            if (now.getHours() !== parseInt(hours) || now.getMinutes() !== parseInt(minutes)) {
                return false;
            }
        }

        // Check frequency
        if (schedule.frequency === 'daily') {
            return true;
        } else if (schedule.frequency === 'weekly' && schedule.dayOfWeek) {
            return now.getDay() === schedule.dayOfWeek;
        } else if (schedule.frequency === 'monthly' && schedule.dayOfMonth) {
            return now.getDate() === schedule.dayOfMonth;
        }

        return false;
    }

    // Approve workflow execution
    async approveWorkflow(executionId, approverId, comments) {
        const execution = await WorkflowExecution.findById(executionId);
        if (!execution) throw new Error('Execution not found');

        execution.approvals.push({
            approver: approverId,
            status: 'approved',
            comments,
            respondedAt: new Date()
        });

        // Check if all required approvals are received
        const workflow = await Workflow.findById(execution.workflow);
        const currentStep = workflow.approvalChain.find(step =>
            execution.currentStep.actionId === `approval_${step.step}`
        );

        if (currentStep) {
            const approvedCount = execution.approvals.filter(a => a.status === 'approved').length;

            if (currentStep.type === 'single' ||
                (currentStep.type === 'all' && approvedCount >= currentStep.approvers.length) ||
                (currentStep.type === 'any' && approvedCount > 0)) {
                // Resume workflow
                execution.status = 'running';
                await execution.save();
                await this.executeActions(workflow, execution);
            }
        }

        await execution.save();
        return execution;
    }

    // Get workflow statistics
    async getWorkflowStats(workflowId) {
        const executions = await WorkflowExecution.find({ workflow: workflowId });

        const stats = {
            total: executions.length,
            completed: executions.filter(e => e.status === 'completed').length,
            failed: executions.filter(e => e.status === 'failed').length,
            running: executions.filter(e => e.status === 'running').length,
            avgDuration: 0
        };

        const completedExecutions = executions.filter(e => e.duration);
        if (completedExecutions.length > 0) {
            stats.avgDuration = completedExecutions.reduce((sum, e) => sum + e.duration, 0) / completedExecutions.length;
        }

        return stats;
    }
}

module.exports = new WorkflowEngineService();
