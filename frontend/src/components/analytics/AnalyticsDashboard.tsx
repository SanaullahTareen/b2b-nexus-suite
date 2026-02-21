'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Package, AlertTriangle, Award, BarChart3, PieChart, Clock } from 'lucide-react';

interface VendorScorecard {
    vendor: string;
    complianceScore: number;
    performanceMetrics: {
        totalOrders: number;
        totalRevenue: number;
        onTimeDeliveryRate: string;
        defectRate: string;
        averageQuoteScore: string;
    };
    complianceDetails: {
        esgScore: number;
        certifications: number;
        riskLevel: string;
        violations: number;
    } | null;
    contractStatus: {
        activeContracts: number;
        totalContractValue: number;
    };
    recommendations: string[];
}

interface LandedCostAnalytics {
    totalQuotes: number;
    averageLandedCost: number;
    costBreakdown: {
        averageSubtotal: number;
        averageTaxes: number;
        averageShipping: number;
        averageDuties: number;
        averageInsurance: number;
    };
    byVendor: { [key: string]: any };
    byIncoterm: { [key: string]: any };
}

interface MarginAnalysis {
    totalOrders: number;
    totalRevenue: number;
    averageMargin: number;
    byProduct: { [key: string]: any };
    marginDistribution: {
        low: number;
        medium: number;
        high: number;
    };
}

interface ExceptionDashboard {
    qualityIssues: any[];
    deliveryDelays: any[];
    complianceViolations: any[];
    pricingDeviations: any[];
    contractBreaches: any[];
}

export default function AnalyticsDashboard() {
    const [activeTab, setActiveTab] = useState<'landed-cost' | 'vendor-scorecard' | 'margin' | 'exceptions'>('landed-cost');
    const [vendorId, setVendorId] = useState('');
    const [landedCost, setLandedCost] = useState<LandedCostAnalytics | null>(null);
    const [vendorScorecard, setVendorScorecard] = useState<VendorScorecard | null>(null);
    const [marginAnalysis, setMarginAnalysis] = useState<MarginAnalysis | null>(null);
    const [exceptions, setExceptions] = useState<ExceptionDashboard | null>(null);
    const [loading, setLoading] = useState(false);

    const fetchLandedCostAnalytics = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/analytics/landed-cost', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const data = await response.json();
            setLandedCost(data);
        } catch (error) {
            console.error('Failed to fetch landed cost analytics:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchVendorScorecard = async () => {
        if (!vendorId) return;
        setLoading(true);
        try {
            const response = await fetch(`/api/analytics/vendor-scorecard/${vendorId}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const data = await response.json();
            setVendorScorecard(data);
        } catch (error) {
            console.error('Failed to fetch vendor scorecard:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchMarginAnalysis = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/analytics/margin-analysis', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const data = await response.json();
            setMarginAnalysis(data);
        } catch (error) {
            console.error('Failed to fetch margin analysis:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchExceptions = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/analytics/exceptions', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const data = await response.json();
            setExceptions(data);
        } catch (error) {
            console.error('Failed to fetch exceptions:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'landed-cost') fetchLandedCostAnalytics();
        else if (activeTab === 'margin') fetchMarginAnalysis();
        else if (activeTab === 'exceptions') fetchExceptions();
    }, [activeTab]);

    const getScoreColor = (score: number) => {
        if (score >= 80) return 'text-green-600';
        if (score >= 60) return 'text-blue-600';
        return 'text-red-600';
    };

    const getRiskLevelColor = (level: string) => {
        const colors: { [key: string]: string } = {
            low: 'bg-green-100 text-green-800',
            medium: 'bg-blue-100 text-blue-800',
            high: 'bg-orange-100 text-orange-800',
            critical: 'bg-red-100 text-red-800'
        };
        return colors[level.toLowerCase()] || 'bg-gray-100 text-gray-800';
    };

    return (
        <div className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <BarChart3 className="h-7 w-7" />
                    Analytics & Reporting Hub
                </h2>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6 border-b border-gray-200 dark:border-gray-700">
                <button
                    onClick={() => setActiveTab('landed-cost')}
                    className={`px-4 py-2 font-medium ${activeTab === 'landed-cost'
                        ? 'border-b-2 border-blue-600 text-blue-600'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        }`}
                >
                    Landed Cost
                </button>
                <button
                    onClick={() => setActiveTab('vendor-scorecard')}
                    className={`px-4 py-2 font-medium ${activeTab === 'vendor-scorecard'
                        ? 'border-b-2 border-blue-600 text-blue-600'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        }`}
                >
                    Vendor Scorecard
                </button>
                <button
                    onClick={() => setActiveTab('margin')}
                    className={`px-4 py-2 font-medium ${activeTab === 'margin'
                        ? 'border-b-2 border-blue-600 text-blue-600'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        }`}
                >
                    Margin Analysis
                </button>
                <button
                    onClick={() => setActiveTab('exceptions')}
                    className={`px-4 py-2 font-medium ${activeTab === 'exceptions'
                        ? 'border-b-2 border-blue-600 text-blue-600'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        }`}
                >
                    Exceptions
                </button>
            </div>

            {/* Content */}
            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
            ) : (
                <>
                    {/* Landed Cost Analytics */}
                    {activeTab === 'landed-cost' && landedCost && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                                    <div className="text-sm text-gray-600 dark:text-gray-400">Total Quotes</div>
                                    <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                                        {landedCost.totalQuotes}
                                    </div>
                                </div>
                                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                                    <div className="text-sm text-gray-600 dark:text-gray-400">Avg Landed Cost</div>
                                    <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                                        ${landedCost.averageLandedCost.toFixed(2)}
                                    </div>
                                </div>
                                <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                                    <div className="text-sm text-gray-600 dark:text-gray-400">Cost Breakdown</div>
                                    <div className="mt-1 text-sm text-gray-900 dark:text-white">
                                        <div>Subtotal: ${landedCost.costBreakdown.averageSubtotal.toFixed(2)}</div>
                                        <div>Taxes: ${landedCost.costBreakdown.averageTaxes.toFixed(2)}</div>
                                        <div>Shipping: ${landedCost.costBreakdown.averageShipping.toFixed(2)}</div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                                    <h3 className="font-semibold text-gray-900 dark:text-white mb-4">By Vendor</h3>
                                    <div className="space-y-3">
                                        {Object.entries(landedCost.byVendor).slice(0, 5).map(([vendor, data]: [string, any]) => (
                                            <div key={vendor} className="flex items-center justify-between">
                                                <span className="text-sm text-gray-600 dark:text-gray-400">{vendor}</span>
                                                <span className="font-medium text-gray-900 dark:text-white">
                                                    ${data.averageLandedCost.toFixed(2)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                                    <h3 className="font-semibold text-gray-900 dark:text-white mb-4">By Incoterm</h3>
                                    <div className="space-y-3">
                                        {Object.entries(landedCost.byIncoterm).map(([incoterm, data]: [string, any]) => (
                                            <div key={incoterm} className="flex items-center justify-between">
                                                <span className="text-sm text-gray-600 dark:text-gray-400">{incoterm}</span>
                                                <span className="font-medium text-gray-900 dark:text-white">
                                                    ${data.averageLandedCost.toFixed(2)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Vendor Scorecard */}
                    {activeTab === 'vendor-scorecard' && (
                        <div className="space-y-6">
                            <div className="flex gap-4">
                                <input
                                    type="text"
                                    placeholder="Enter Vendor ID"
                                    value={vendorId}
                                    onChange={(e) => setVendorId(e.target.value)}
                                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                                />
                                <button
                                    onClick={fetchVendorScorecard}
                                    disabled={!vendorId}
                                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                                >
                                    Generate Scorecard
                                </button>
                            </div>

                            {vendorScorecard && (
                                <div className="space-y-6">
                                    <div className="p-6 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Overall Compliance Score</h3>
                                                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Based on multiple performance factors</p>
                                            </div>
                                            <div className={`text-5xl font-bold ${getScoreColor(vendorScorecard.complianceScore)}`}>
                                                {vendorScorecard.complianceScore}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                        <div className="p-4 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg">
                                            <div className="text-sm text-gray-600 dark:text-gray-400">Total Orders</div>
                                            <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                                                {vendorScorecard.performanceMetrics.totalOrders}
                                            </div>
                                        </div>
                                        <div className="p-4 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg">
                                            <div className="text-sm text-gray-600 dark:text-gray-400">Total Revenue</div>
                                            <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                                                ${vendorScorecard.performanceMetrics.totalRevenue.toFixed(2)}
                                            </div>
                                        </div>
                                        <div className="p-4 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg">
                                            <div className="text-sm text-gray-600 dark:text-gray-400">On-Time Delivery</div>
                                            <div className="mt-1 text-2xl font-bold text-green-600">
                                                {vendorScorecard.performanceMetrics.onTimeDeliveryRate}%
                                            </div>
                                        </div>
                                        <div className="p-4 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg">
                                            <div className="text-sm text-gray-600 dark:text-gray-400">Defect Rate</div>
                                            <div className="mt-1 text-2xl font-bold text-red-600">
                                                {vendorScorecard.performanceMetrics.defectRate}%
                                            </div>
                                        </div>
                                    </div>

                                    {vendorScorecard.complianceDetails && (
                                        <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                                            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Compliance Details</h3>
                                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                                <div>
                                                    <div className="text-sm text-gray-600 dark:text-gray-400">ESG Score</div>
                                                    <div className={`mt-1 text-xl font-bold ${getScoreColor(vendorScorecard.complianceDetails.esgScore)}`}>
                                                        {vendorScorecard.complianceDetails.esgScore}
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-sm text-gray-600 dark:text-gray-400">Certifications</div>
                                                    <div className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                                                        {vendorScorecard.complianceDetails.certifications}
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-sm text-gray-600 dark:text-gray-400">Risk Level</div>
                                                    <span className={`mt-1 inline-block px-3 py-1 rounded-full text-sm font-medium ${getRiskLevelColor(vendorScorecard.complianceDetails.riskLevel)}`}>
                                                        {vendorScorecard.complianceDetails.riskLevel}
                                                    </span>
                                                </div>
                                                <div>
                                                    <div className="text-sm text-gray-600 dark:text-gray-400">Violations</div>
                                                    <div className="mt-1 text-xl font-bold text-red-600">
                                                        {vendorScorecard.complianceDetails.violations}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {vendorScorecard.recommendations.length > 0 && (
                                        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                                            <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                                                <AlertTriangle className="h-5 w-5 text-blue-600" />
                                                Recommendations
                                            </h3>
                                            <ul className="space-y-2">
                                                {vendorScorecard.recommendations.map((rec, index) => (
                                                    <li key={index} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2">
                                                        <span className="text-blue-600">•</span>
                                                        {rec}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Margin Analysis */}
                    {activeTab === 'margin' && marginAnalysis && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                                    <div className="text-sm text-gray-600 dark:text-gray-400">Total Orders</div>
                                    <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                                        {marginAnalysis.totalOrders}
                                    </div>
                                </div>
                                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                                    <div className="text-sm text-gray-600 dark:text-gray-400">Total Revenue</div>
                                    <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                                        ${marginAnalysis.totalRevenue.toFixed(2)}
                                    </div>
                                </div>
                                <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                                    <div className="text-sm text-gray-600 dark:text-gray-400">Avg Margin</div>
                                    <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                                        {marginAnalysis.averageMargin.toFixed(2)}%
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                                <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Margin Distribution</h3>
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                                        <div className="text-3xl font-bold text-red-600">{marginAnalysis.marginDistribution.low}</div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">Low (&lt;15%)</div>
                                    </div>
                                    <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                                        <div className="text-3xl font-bold text-blue-600">{marginAnalysis.marginDistribution.medium}</div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">Medium (15-30%)</div>
                                    </div>
                                    <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                                        <div className="text-3xl font-bold text-green-600">{marginAnalysis.marginDistribution.high}</div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">High (&gt;30%)</div>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                                <h3 className="font-semibold text-gray-900 dark:text-white mb-4">By Product</h3>
                                <div className="space-y-3">
                                    {Object.entries(marginAnalysis.byProduct).slice(0, 10).map(([product, data]: [string, any]) => (
                                        <div key={product} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded">
                                            <div className="flex-1">
                                                <div className="font-medium text-gray-900 dark:text-white">{product}</div>
                                                <div className="text-sm text-gray-600 dark:text-gray-400">
                                                    {data.count} units • ${data.totalRevenue.toFixed(2)} revenue
                                                </div>
                                            </div>
                                            <div className={`text-xl font-bold ${getScoreColor(data.averageMargin)}`}>
                                                {data.averageMargin.toFixed(1)}%
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Exceptions Dashboard */}
                    {activeTab === 'exceptions' && exceptions && (
                        <div className="space-y-6">
                            {/* Quality Issues */}
                            {exceptions.qualityIssues.length > 0 && (
                                <div className="p-4 border border-red-200 dark:border-red-800 rounded-lg">
                                    <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                                        <AlertTriangle className="h-5 w-5 text-red-600" />
                                        Quality Issues ({exceptions.qualityIssues.length})
                                    </h3>
                                    <div className="space-y-2">
                                        {exceptions.qualityIssues.slice(0, 5).map((issue, index) => (
                                            <div key={index} className="p-3 bg-red-50 dark:bg-red-900/20 rounded flex items-center justify-between">
                                                <div>
                                                    <div className="font-medium text-gray-900 dark:text-white">{issue.trackingNumber}</div>
                                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                                        {issue.vendor} • {issue.issues} issue(s)
                                                    </div>
                                                </div>
                                                <span className={`px-3 py-1 rounded-full text-sm font-medium ${issue.severity === 'critical' ? 'bg-red-100 text-red-800' : 'bg-orange-100 text-orange-800'
                                                    }`}>
                                                    {issue.severity}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Delivery Delays */}
                            {exceptions.deliveryDelays.length > 0 && (
                                <div className="p-4 border border-orange-200 dark:border-orange-800 rounded-lg">
                                    <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                                        <Clock className="h-5 w-5 text-orange-600" />
                                        Delivery Delays ({exceptions.deliveryDelays.length})
                                    </h3>
                                    <div className="space-y-2">
                                        {exceptions.deliveryDelays.slice(0, 5).map((delay, index) => (
                                            <div key={index} className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded flex items-center justify-between">
                                                <div>
                                                    <div className="font-medium text-gray-900 dark:text-white">{delay.trackingNumber}</div>
                                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                                        {delay.vendor} • Expected: {new Date(delay.expectedDelivery).toLocaleDateString()}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-bold text-orange-600">{delay.daysOverdue} days</div>
                                                    <div className="text-xs text-gray-500 dark:text-gray-400">overdue</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Compliance Violations */}
                            {exceptions.complianceViolations.length > 0 && (
                                <div className="p-4 border border-red-200 dark:border-red-800 rounded-lg">
                                    <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                                        <AlertTriangle className="h-5 w-5 text-red-600" />
                                        Compliance Violations ({exceptions.complianceViolations.length})
                                    </h3>
                                    <div className="space-y-2">
                                        {exceptions.complianceViolations.slice(0, 5).map((violation, index) => (
                                            <div key={index} className="p-3 bg-red-50 dark:bg-red-900/20 rounded">
                                                <div className="flex items-center justify-between">
                                                    <div className="font-medium text-gray-900 dark:text-white">{violation.vendor}</div>
                                                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRiskLevelColor(violation.severity)}`}>
                                                        {violation.severity}
                                                    </span>
                                                </div>
                                                <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                                    {violation.violationType} • {new Date(violation.date).toLocaleDateString()}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Contract Breaches */}
                            {exceptions.contractBreaches.length > 0 && (
                                <div className="p-4 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                                    <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                                        <AlertTriangle className="h-5 w-5 text-yellow-600" />
                                        Contract Breaches ({exceptions.contractBreaches.length})
                                    </h3>
                                    <div className="space-y-2">
                                        {exceptions.contractBreaches.slice(0, 5).map((breach, index) => (
                                            <div key={index} className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded">
                                                <div className="font-medium text-gray-900 dark:text-white">{breach.contractNumber}</div>
                                                <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                                    {breach.buyer} ↔ {breach.vendor} • Expired: {new Date(breach.expirationDate).toLocaleDateString()}
                                                </div>
                                                <div className="text-sm font-semibold text-yellow-600 mt-1">
                                                    {breach.daysExpired} days expired
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
