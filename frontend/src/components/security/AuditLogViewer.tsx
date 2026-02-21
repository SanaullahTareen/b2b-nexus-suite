'use client';

import { useState, useEffect } from 'react';
import { Shield, Search, Filter, AlertTriangle, CheckCircle, Clock, Eye } from 'lucide-react';

interface AuditLog {
    _id: string;
    entity: string;
    entityId: string;
    action: string;
    actor: string;
    actorRole: string;
    actorIp: string;
    description: string;
    severity: string;
    compliance: {
        requiresReview: boolean;
        financial: boolean;
        dataPrivacy: boolean;
    };
    createdAt: Date;
}

export default function AuditLogViewer() {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(false);
    const [filters, setFilters] = useState({
        entity: 'all',
        severity: 'all',
        action: 'all',
        startDate: '',
        endDate: ''
    });
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

    useEffect(() => {
        fetchAuditLogs();
    }, [filters]);

    const fetchAuditLogs = async () => {
        setLoading(true);
        try {
            // Build query string
            const params = new URLSearchParams();
            if (filters.entity !== 'all') params.append('entity', filters.entity);
            if (filters.severity !== 'all') params.append('severity', filters.severity);
            if (filters.action !== 'all') params.append('action', filters.action);
            if (filters.startDate) params.append('startDate', filters.startDate);
            if (filters.endDate) params.append('endDate', filters.endDate);

            // This would be implemented in the backend
            const response = await fetch(`/api/audit-logs?${params.toString()}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });

            if (response.ok) {
                const data = await response.json();
                setLogs(data);
            }
        } catch (error) {
            console.error('Failed to fetch audit logs:', error);
        } finally {
            setLoading(false);
        }
    };

    const getSeverityColor = (severity: string) => {
        const colors: { [key: string]: string } = {
            low: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
            medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
            high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
            critical: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
        };
        return colors[severity] || 'bg-gray-100 text-gray-800';
    };

    const getSeverityIcon = (severity: string) => {
        if (severity === 'critical' || severity === 'high') {
            return <AlertTriangle className="h-4 w-4" />;
        }
        return <CheckCircle className="h-4 w-4" />;
    };

    const filteredLogs = logs.filter(log => {
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        return (
            log.description.toLowerCase().includes(query) ||
            log.entity.toLowerCase().includes(query) ||
            log.action.toLowerCase().includes(query) ||
            log.actor.toLowerCase().includes(query)
        );
    });

    return (
        <div className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <Shield className="h-7 w-7" />
                    Audit Logs & Security
                </h2>
            </div>

            {/* Search and Filters */}
            <div className="mb-6 space-y-4">
                {/* Search Bar */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search audit logs..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    />
                </div>

                {/* Filter Row */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <select
                        value={filters.entity}
                        onChange={(e) => setFilters({ ...filters, entity: e.target.value })}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    >
                        <option value="all">All Entities</option>
                        <option value="user">Users</option>
                        <option value="product">Products</option>
                        <option value="order">Orders</option>
                        <option value="contract">Contracts</option>
                        <option value="pricing">Pricing</option>
                        <option value="shipment">Shipments</option>
                        <option value="payment">Payments</option>
                    </select>

                    <select
                        value={filters.severity}
                        onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    >
                        <option value="all">All Severity</option>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="critical">Critical</option>
                    </select>

                    <select
                        value={filters.action}
                        onChange={(e) => setFilters({ ...filters, action: e.target.value })}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    >
                        <option value="all">All Actions</option>
                        <option value="create">Create</option>
                        <option value="update">Update</option>
                        <option value="delete">Delete</option>
                        <option value="view">View</option>
                        <option value="login">Login</option>
                        <option value="logout">Logout</option>
                    </select>

                    <input
                        type="date"
                        value={filters.startDate}
                        onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    />

                    <input
                        type="date"
                        value={filters.endDate}
                        onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    />
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <div className="text-sm text-gray-600 dark:text-gray-400">Total Logs</div>
                    <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                        {filteredLogs.length}
                    </div>
                </div>
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                    <div className="text-sm text-gray-600 dark:text-gray-400">Critical Events</div>
                    <div className="mt-1 text-2xl font-bold text-red-600">
                        {filteredLogs.filter(log => log.severity === 'critical').length}
                    </div>
                </div>
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <div className="text-sm text-gray-600 dark:text-gray-400">Requires Review</div>
                    <div className="mt-1 text-2xl font-bold text-blue-600">
                        {filteredLogs.filter(log => log.compliance?.requiresReview).length}
                    </div>
                </div>
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <div className="text-sm text-gray-600 dark:text-gray-400">Financial Events</div>
                    <div className="mt-1 text-2xl font-bold text-green-600">
                        {filteredLogs.filter(log => log.compliance?.financial).length}
                    </div>
                </div>
            </div>

            {/* Logs Table */}
            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Logs List */}
                    <div className="space-y-2 max-h-[600px] overflow-y-auto">
                        {filteredLogs.map((log) => (
                            <div
                                key={log._id}
                                onClick={() => setSelectedLog(log)}
                                className={`p-4 border rounded-lg cursor-pointer hover:shadow-md transition-shadow ${selectedLog?._id === log._id
                                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                    : 'border-gray-200 dark:border-gray-700'
                                    }`}
                            >
                                <div className="flex items-start justify-between mb-2">
                                    <div className="flex items-start gap-3 flex-1">
                                        <div className={`p-2 rounded-lg ${getSeverityColor(log.severity)}`}>
                                            {getSeverityIcon(log.severity)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="font-semibold text-gray-900 dark:text-white">
                                                    {log.action.toUpperCase()}
                                                </span>
                                                <span className="text-sm px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-gray-600 dark:text-gray-400">
                                                    {log.entity}
                                                </span>
                                            </div>
                                            <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                                                {log.description}
                                            </p>
                                            <div className="flex items-center gap-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
                                                <span>{log.actorRole}</span>
                                                <span>•</span>
                                                <span>{log.actorIp}</span>
                                                <span>•</span>
                                                <span>{new Date(log.createdAt).toLocaleString()}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Compliance Badges */}
                                {(log.compliance?.requiresReview || log.compliance?.financial || log.compliance?.dataPrivacy) && (
                                    <div className="flex gap-2 mt-2">
                                        {log.compliance.requiresReview && (
                                            <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 rounded">
                                                Requires Review
                                            </span>
                                        )}
                                        {log.compliance.financial && (
                                            <span className="text-xs px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 rounded">
                                                Financial
                                            </span>
                                        )}
                                        {log.compliance.dataPrivacy && (
                                            <span className="text-xs px-2 py-1 bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 rounded">
                                                Data Privacy
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}

                        {filteredLogs.length === 0 && (
                            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                                No audit logs found
                            </div>
                        )}
                    </div>

                    {/* Log Details */}
                    <div>
                        {selectedLog ? (
                            <div className="sticky top-6 p-6 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-700">
                                <div className="flex items-start justify-between mb-4">
                                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                                        Log Details
                                    </h3>
                                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getSeverityColor(selectedLog.severity)}`}>
                                        {selectedLog.severity}
                                    </span>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Action</div>
                                        <div className="font-medium text-gray-900 dark:text-white">
                                            {selectedLog.action.toUpperCase()}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Entity</div>
                                        <div className="font-medium text-gray-900 dark:text-white">
                                            {selectedLog.entity}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Entity ID</div>
                                        <div className="font-mono text-sm text-gray-900 dark:text-white">
                                            {selectedLog.entityId}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Description</div>
                                        <div className="text-gray-900 dark:text-white">
                                            {selectedLog.description}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Actor</div>
                                        <div className="space-y-1">
                                            <div className="text-gray-900 dark:text-white">
                                                {selectedLog.actor}
                                            </div>
                                            <div className="text-sm text-gray-600 dark:text-gray-400">
                                                Role: {selectedLog.actorRole}
                                            </div>
                                            <div className="text-sm text-gray-600 dark:text-gray-400">
                                                IP: {selectedLog.actorIp}
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Timestamp</div>
                                        <div className="flex items-center gap-2 text-gray-900 dark:text-white">
                                            <Clock className="h-4 w-4" />
                                            {new Date(selectedLog.createdAt).toLocaleString()}
                                        </div>
                                    </div>

                                    {selectedLog.compliance && (
                                        <div>
                                            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Compliance Flags</div>
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded">
                                                    <span className="text-sm text-gray-700 dark:text-gray-300">Requires Review</span>
                                                    {selectedLog.compliance.requiresReview ? (
                                                        <CheckCircle className="h-5 w-5 text-green-600" />
                                                    ) : (
                                                        <span className="text-gray-400">-</span>
                                                    )}
                                                </div>
                                                <div className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded">
                                                    <span className="text-sm text-gray-700 dark:text-gray-300">Financial Transaction</span>
                                                    {selectedLog.compliance.financial ? (
                                                        <CheckCircle className="h-5 w-5 text-green-600" />
                                                    ) : (
                                                        <span className="text-gray-400">-</span>
                                                    )}
                                                </div>
                                                <div className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded">
                                                    <span className="text-sm text-gray-700 dark:text-gray-300">Data Privacy Related</span>
                                                    {selectedLog.compliance.dataPrivacy ? (
                                                        <CheckCircle className="h-5 w-5 text-green-600" />
                                                    ) : (
                                                        <span className="text-gray-400">-</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                                Select a log to view details
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
