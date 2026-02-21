'use client';

import { useState, useEffect } from 'react';
import { FileText, Download, Calendar, CheckCircle, AlertCircle, Clock, Users } from 'lucide-react';

interface Contract {
    _id: string;
    contractNumber: string;
    buyer: { _id: string; name: string };
    vendor: { _id: string; name: string };
    type: string;
    status: string;
    contractValue: number;
    startDate: Date;
    expirationDate: Date;
    signatures: any[];
    terms: string;
    createdAt: Date;
}

export default function ContractManagement() {
    const [contracts, setContracts] = useState<Contract[]>([]);
    const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [filter, setFilter] = useState<'all' | 'active' | 'pending' | 'expired'>('all');

    useEffect(() => {
        fetchContracts();
    }, []);

    const fetchContracts = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/contracts', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const data = await response.json();
            setContracts(data);
        } catch (error) {
            console.error('Failed to fetch contracts:', error);
        } finally {
            setLoading(false);
        }
    };

    const signContract = async (contractId: string) => {
        try {
            const response = await fetch(`/api/contracts/${contractId}/sign`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ method: 'e-signature' })
            });

            if (response.ok) {
                alert('Contract signed successfully!');
                fetchContracts();
                if (selectedContract?._id === contractId) {
                    const data = await response.json();
                    setSelectedContract(data);
                }
            }
        } catch (error) {
            console.error('Failed to sign contract:', error);
            alert('Failed to sign contract');
        }
    };

    const getStatusColor = (status: string) => {
        const colors: { [key: string]: string } = {
            draft: 'bg-gray-100 text-gray-800',
            pending: 'bg-blue-100 text-blue-800',
            active: 'bg-green-100 text-green-800',
            expired: 'bg-red-100 text-red-800',
            terminated: 'bg-red-100 text-red-800'
        };
        return colors[status] || 'bg-gray-100 text-gray-800';
    };

    const getDaysUntilExpiration = (expirationDate: Date) => {
        const days = Math.ceil((new Date(expirationDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        return days;
    };

    const filteredContracts = contracts.filter(contract => {
        if (filter === 'all') return true;
        return contract.status === filter;
    });

    return (
        <div className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <FileText className="h-7 w-7" />
                    Contract Management
                </h2>
                <button
                    onClick={() => setShowCreateForm(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                    Create Contract
                </button>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 mb-6">
                <button
                    onClick={() => setFilter('all')}
                    className={`px-4 py-2 rounded-lg ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                        }`}
                >
                    All
                </button>
                <button
                    onClick={() => setFilter('active')}
                    className={`px-4 py-2 rounded-lg ${filter === 'active' ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                        }`}
                >
                    Active
                </button>
                <button
                    onClick={() => setFilter('pending')}
                    className={`px-4 py-2 rounded-lg ${filter === 'pending' ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                        }`}
                >
                    Pending
                </button>
                <button
                    onClick={() => setFilter('expired')}
                    className={`px-4 py-2 rounded-lg ${filter === 'expired' ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                        }`}
                >
                    Expired
                </button>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Contracts List */}
                    <div className="space-y-4">
                        {filteredContracts.map((contract) => {
                            const daysUntilExpiration = getDaysUntilExpiration(contract.expirationDate);
                            const isExpiringSoon = daysUntilExpiration > 0 && daysUntilExpiration <= 30;

                            return (
                                <div
                                    key={contract._id}
                                    onClick={() => setSelectedContract(contract)}
                                    className={`p-4 border rounded-lg cursor-pointer hover:shadow-md transition-shadow ${selectedContract?._id === contract._id
                                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                        : 'border-gray-200 dark:border-gray-700'
                                        }`}
                                >
                                    <div className="flex items-start justify-between mb-2">
                                        <div>
                                            <h3 className="font-semibold text-gray-900 dark:text-white">
                                                {contract.contractNumber}
                                            </h3>
                                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                                {contract.buyer.name} ↔ {contract.vendor.name}
                                            </p>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(contract.status)}`}>
                                            {contract.status}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 mt-3 text-sm">
                                        <div>
                                            <div className="text-gray-600 dark:text-gray-400">Type</div>
                                            <div className="font-medium text-gray-900 dark:text-white">
                                                {contract.type.replace(/_/g, ' ').toUpperCase()}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="text-gray-600 dark:text-gray-400">Value</div>
                                            <div className="font-medium text-gray-900 dark:text-white">
                                                ${contract.contractValue?.toLocaleString() || 'N/A'}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="text-gray-600 dark:text-gray-400">Start Date</div>
                                            <div className="font-medium text-gray-900 dark:text-white">
                                                {new Date(contract.startDate).toLocaleDateString()}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="text-gray-600 dark:text-gray-400">Expiration</div>
                                            <div className="font-medium text-gray-900 dark:text-white">
                                                {new Date(contract.expirationDate).toLocaleDateString()}
                                            </div>
                                        </div>
                                    </div>

                                    {isExpiringSoon && contract.status === 'active' && (
                                        <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded flex items-center gap-2 text-sm text-blue-800 dark:text-blue-200">
                                            <AlertCircle className="h-4 w-4" />
                                            Expires in {daysUntilExpiration} days
                                        </div>
                                    )}

                                    <div className="mt-3 flex items-center gap-2 text-sm">
                                        <Users className="h-4 w-4 text-gray-400" />
                                        <span className="text-gray-600 dark:text-gray-400">
                                            {contract.signatures.length} signature(s)
                                        </span>
                                    </div>
                                </div>
                            );
                        })}

                        {filteredContracts.length === 0 && (
                            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                                No contracts found
                            </div>
                        )}
                    </div>

                    {/* Contract Details */}
                    <div>
                        {selectedContract ? (
                            <div className="sticky top-6 p-6 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-700">
                                <div className="flex items-start justify-between mb-4">
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                                            {selectedContract.contractNumber}
                                        </h3>
                                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                            Created on {new Date(selectedContract.createdAt).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <button className="p-2 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg">
                                        <Download className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    {/* Parties */}
                                    <div>
                                        <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Parties</h4>
                                        <div className="space-y-2">
                                            <div className="p-3 bg-white dark:bg-gray-800 rounded">
                                                <div className="text-sm text-gray-600 dark:text-gray-400">Buyer</div>
                                                <div className="font-medium text-gray-900 dark:text-white">
                                                    {selectedContract.buyer.name}
                                                </div>
                                            </div>
                                            <div className="p-3 bg-white dark:bg-gray-800 rounded">
                                                <div className="text-sm text-gray-600 dark:text-gray-400">Vendor</div>
                                                <div className="font-medium text-gray-900 dark:text-white">
                                                    {selectedContract.vendor.name}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Contract Details */}
                                    <div>
                                        <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Contract Details</h4>
                                        <div className="p-3 bg-white dark:bg-gray-800 rounded space-y-2">
                                            <div className="flex justify-between">
                                                <span className="text-gray-600 dark:text-gray-400">Type:</span>
                                                <span className="font-medium text-gray-900 dark:text-white">
                                                    {selectedContract.type.replace(/_/g, ' ')}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600 dark:text-gray-400">Value:</span>
                                                <span className="font-medium text-gray-900 dark:text-white">
                                                    ${selectedContract.contractValue?.toLocaleString() || 'N/A'}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600 dark:text-gray-400">Duration:</span>
                                                <span className="font-medium text-gray-900 dark:text-white">
                                                    {new Date(selectedContract.startDate).toLocaleDateString()} - {new Date(selectedContract.expirationDate).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Terms */}
                                    <div>
                                        <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Terms & Conditions</h4>
                                        <div className="p-3 bg-white dark:bg-gray-800 rounded text-sm text-gray-700 dark:text-gray-300 max-h-40 overflow-y-auto">
                                            {selectedContract.terms || 'No terms specified'}
                                        </div>
                                    </div>

                                    {/* Signatures */}
                                    <div>
                                        <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Signatures</h4>
                                        {selectedContract.signatures.length > 0 ? (
                                            <div className="space-y-2">
                                                {selectedContract.signatures.map((sig: any, index: number) => (
                                                    <div key={index} className="p-3 bg-white dark:bg-gray-800 rounded flex items-center gap-3">
                                                        <CheckCircle className="h-5 w-5 text-green-600" />
                                                        <div className="flex-1">
                                                            <div className="font-medium text-gray-900 dark:text-white">
                                                                {sig.role} signed
                                                            </div>
                                                            <div className="text-xs text-gray-600 dark:text-gray-400">
                                                                {new Date(sig.signedAt).toLocaleString()}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="p-3 bg-white dark:bg-gray-800 rounded text-sm text-gray-600 dark:text-gray-400">
                                                No signatures yet
                                            </div>
                                        )}
                                    </div>

                                    {/* Actions */}
                                    {selectedContract.status === 'pending' && (
                                        <button
                                            onClick={() => signContract(selectedContract._id)}
                                            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                                        >
                                            <CheckCircle className="h-5 w-5" />
                                            Sign Contract
                                        </button>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                                Select a contract to view details
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
