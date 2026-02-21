"use client";

import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Clock } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";

interface Transaction {
    _id: string;
    wallet: {
        user: {
            name: string;
            email: string;
        };
    };
    amount: number;
    status: string;
    createdAt: string;
}

export default function AdminFinancePage() {
    const [withdrawals, setWithdrawals] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const { token } = useAuth();

    useEffect(() => {
        const fetchWithdrawals = async () => {
            try {
                const res = await fetch("http://localhost:5000/api/wallet/withdrawals", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const data = await res.json();
                setWithdrawals(data);
            } catch (error) {
                console.error("Failed to fetch withdrawals", error);
            } finally {
                setLoading(false);
            }
        };

        if (token) {
            fetchWithdrawals();
        }
    }, [token]);

    const handleProcess = async (id: string, status: 'completed' | 'failed') => {
        try {
            const res = await fetch(`http://localhost:5000/api/wallet/withdrawals/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ status }),
            });

            if (res.ok) {
                setWithdrawals(withdrawals.filter(w => w._id !== id));
                alert(`Withdrawal ${status}`);
            }
        } catch (error) {
            console.error("Failed to process withdrawal", error);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Finance & Payouts</h1>
                    <p className="text-slate-500 dark:text-slate-400">Review and process withdrawal requests</p>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                    <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-500" />
                        Pending Withdrawals
                    </h3>
                </div>

                {loading ? (
                    <div className="p-8 text-center text-slate-500">Loading requests...</div>
                ) : withdrawals.length === 0 ? (
                    <div className="p-16 text-center text-slate-500">No pending withdrawals.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-slate-500 uppercase bg-slate-50 dark:bg-slate-900/50">
                                <tr>
                                    <th className="px-6 py-3">Vendor</th>
                                    <th className="px-6 py-3">Amount</th>
                                    <th className="px-6 py-3">Date Requested</th>
                                    <th className="px-6 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {withdrawals.map((tx) => (
                                    <tr key={tx._id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-slate-900 dark:text-white">{tx.wallet.user.name}</div>
                                            <div className="text-xs text-slate-500">{tx.wallet.user.email}</div>
                                        </td>
                                        <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                                            ${tx.amount.toFixed(2)}
                                        </td>
                                        <td className="px-6 py-4 text-slate-500">
                                            {new Date(tx.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    size="sm"
                                                    className="bg-green-600 hover:bg-green-700 text-white"
                                                    onClick={() => handleProcess(tx._id, "completed")}
                                                >
                                                    <CheckCircle className="w-4 h-4 mr-1" /> Approve
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="text-red-600 hover:bg-red-50 border-red-200"
                                                    onClick={() => handleProcess(tx._id, "failed")}
                                                >
                                                    <XCircle className="w-4 h-4 mr-1" /> Reject
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
