'use client';

import { useState, useEffect } from 'react';
import { Package, MapPin, Clock, CheckCircle, AlertCircle, Truck, FileText } from 'lucide-react';

interface Milestone {
    stage: string;
    timestamp: Date;
    location: string;
    description: string;
    status: 'completed' | 'in_progress' | 'pending' | 'delayed';
}

interface QualityControl {
    status: string;
    inspector: string;
    inspectionDate: Date;
    certificateUrl?: string;
}

interface Issue {
    type: string;
    severity: string;
    description: string;
    reportedAt: Date;
    status: string;
}

interface Shipment {
    _id: string;
    trackingNumber: string;
    status: string;
    milestones: Milestone[];
    location: {
        origin: string;
        current: string;
        destination: string;
    };
    expectedDelivery: Date;
    actualDelivery?: Date;
    qualityControl: QualityControl;
    issues: Issue[];
    environmental: {
        carbonFootprint: number;
    };
}

export default function ShipmentTracking() {
    const [trackingNumber, setTrackingNumber] = useState('');
    const [shipment, setShipment] = useState<Shipment | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const trackShipment = async () => {
        if (!trackingNumber) return;

        setLoading(true);
        setError('');

        try {
            const response = await fetch(`/api/shipments/${trackingNumber}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (!response.ok) {
                throw new Error('Shipment not found');
            }

            const data = await response.json();
            setShipment(data);
        } catch (err: any) {
            setError(err.message || 'Failed to track shipment');
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        const colors: { [key: string]: string } = {
            completed: 'bg-green-100 text-green-800',
            in_progress: 'bg-blue-100 text-blue-800',
            pending: 'bg-gray-100 text-gray-800',
            delayed: 'bg-red-100 text-red-800'
        };
        return colors[status] || 'bg-gray-100 text-gray-800';
    };

    const getMilestoneIcon = (stage: string) => {
        if (stage.includes('production')) return <Package className="h-5 w-5" />;
        if (stage.includes('transit') || stage.includes('dispatch')) return <Truck className="h-5 w-5" />;
        if (stage.includes('qc') || stage.includes('inspection')) return <CheckCircle className="h-5 w-5" />;
        if (stage.includes('delivered')) return <CheckCircle className="h-5 w-5" />;
        return <Clock className="h-5 w-5" />;
    };

    return (
        <div className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow">
            <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">Track Shipment</h2>

            {/* Tracking Input */}
            <div className="mb-8">
                <div className="flex gap-4">
                    <input
                        type="text"
                        placeholder="Enter tracking number"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && trackShipment()}
                        className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    />
                    <button
                        onClick={trackShipment}
                        disabled={loading || !trackingNumber}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? 'Tracking...' : 'Track'}
                    </button>
                </div>
                {error && (
                    <p className="mt-2 text-red-600 text-sm">{error}</p>
                )}
            </div>

            {shipment && (
                <div className="space-y-6">
                    {/* Shipment Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                            <div className="text-sm text-gray-600 dark:text-gray-400">Status</div>
                            <div className={`mt-1 inline-block px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(shipment.status)}`}>
                                {shipment.status.replace(/_/g, ' ').toUpperCase()}
                            </div>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                            <div className="text-sm text-gray-600 dark:text-gray-400">Origin</div>
                            <div className="mt-1 font-medium text-gray-900 dark:text-white flex items-center gap-2">
                                <MapPin className="h-4 w-4" />
                                {shipment.location.origin}
                            </div>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                            <div className="text-sm text-gray-600 dark:text-gray-400">Current Location</div>
                            <div className="mt-1 font-medium text-gray-900 dark:text-white flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-blue-500" />
                                {shipment.location.current}
                            </div>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                            <div className="text-sm text-gray-600 dark:text-gray-400">Destination</div>
                            <div className="mt-1 font-medium text-gray-900 dark:text-white flex items-center gap-2">
                                <MapPin className="h-4 w-4" />
                                {shipment.location.destination}
                            </div>
                        </div>
                    </div>

                    {/* Expected Delivery */}
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">Expected Delivery</div>
                                <div className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
                                    {new Date(shipment.expectedDelivery).toLocaleDateString('en-US', {
                                        weekday: 'long',
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                    })}
                                </div>
                            </div>
                            {shipment.actualDelivery && (
                                <div>
                                    <div className="text-sm text-gray-600 dark:text-gray-400">Delivered On</div>
                                    <div className="mt-1 text-lg font-semibold text-green-600">
                                        {new Date(shipment.actualDelivery).toLocaleDateString()}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Quality Control */}
                    {shipment.qualityControl && (
                        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                                <CheckCircle className="h-5 w-5 text-green-600" />
                                Quality Control
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
                                <div>
                                    <div className="text-sm text-gray-600 dark:text-gray-400">Status</div>
                                    <div className={`mt-1 inline-block px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(shipment.qualityControl.status)}`}>
                                        {shipment.qualityControl.status}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-sm text-gray-600 dark:text-gray-400">Inspector</div>
                                    <div className="mt-1 font-medium text-gray-900 dark:text-white">
                                        {shipment.qualityControl.inspector}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-sm text-gray-600 dark:text-gray-400">Inspection Date</div>
                                    <div className="mt-1 font-medium text-gray-900 dark:text-white">
                                        {new Date(shipment.qualityControl.inspectionDate).toLocaleDateString()}
                                    </div>
                                </div>
                            </div>
                            {shipment.qualityControl.certificateUrl && (
                                <a
                                    href={shipment.qualityControl.certificateUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-3 inline-flex items-center gap-2 text-blue-600 hover:text-blue-800"
                                >
                                    <FileText className="h-4 w-4" />
                                    View Certificate
                                </a>
                            )}
                        </div>
                    )}

                    {/* Timeline */}
                    <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Shipment Timeline</h3>
                        <div className="relative">
                            {shipment.milestones.map((milestone, index) => (
                                <div key={index} className="flex gap-4 pb-8 relative">
                                    {/* Vertical Line */}
                                    {index !== shipment.milestones.length - 1 && (
                                        <div className="absolute left-6 top-12 bottom-0 w-0.5 bg-gray-300 dark:bg-gray-600" />
                                    )}

                                    {/* Icon */}
                                    <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${milestone.status === 'completed' ? 'bg-green-100 text-green-600' :
                                        milestone.status === 'in_progress' ? 'bg-blue-100 text-blue-600' :
                                            milestone.status === 'delayed' ? 'bg-red-100 text-red-600' :
                                                'bg-gray-100 text-gray-400'
                                        }`}>
                                        {getMilestoneIcon(milestone.stage)}
                                    </div>

                                    {/* Content */}
                                    <div className="flex-1 pt-2">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-medium text-gray-900 dark:text-white">
                                                {milestone.stage.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                            </h4>
                                            <span className="text-sm text-gray-500 dark:text-gray-400">
                                                {new Date(milestone.timestamp).toLocaleString()}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                            {milestone.description}
                                        </p>
                                        <div className="mt-1 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                                            <MapPin className="h-4 w-4" />
                                            {milestone.location}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Issues */}
                    {shipment.issues && shipment.issues.length > 0 && (
                        <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                                <AlertCircle className="h-5 w-5 text-red-600" />
                                Issues Reported ({shipment.issues.length})
                            </h3>
                            <div className="space-y-3">
                                {shipment.issues.map((issue, index) => (
                                    <div key={index} className="p-3 bg-white dark:bg-gray-800 rounded border border-red-200 dark:border-red-800">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className={`px-2 py-1 rounded text-xs font-medium ${issue.severity === 'critical' ? 'bg-red-100 text-red-800' :
                                                        issue.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                                                            'bg-blue-100 text-blue-800'
                                                        }`}>
                                                        {issue.severity}
                                                    </span>
                                                    <span className="font-medium text-gray-900 dark:text-white">{issue.type}</span>
                                                </div>
                                                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{issue.description}</p>
                                                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                                    Reported: {new Date(issue.reportedAt).toLocaleString()}
                                                </div>
                                            </div>
                                            <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(issue.status)}`}>
                                                {issue.status}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Environmental Impact */}
                    {shipment.environmental && (
                        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Environmental Impact</h3>
                            <div className="flex items-center gap-2">
                                <span className="text-2xl">🌱</span>
                                <div>
                                    <div className="text-sm text-gray-600 dark:text-gray-400">Carbon Footprint</div>
                                    <div className="font-medium text-gray-900 dark:text-white">
                                        {shipment.environmental.carbonFootprint.toFixed(2)} kg CO₂
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
