"use client";

import { Button } from "@/components/ui/button";
import { DollarSign, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { Input } from "@/components/ui/input";

interface Transaction {
    _id: string;
    type: 'credit' | 'debit';
    amount: number;
    description: string;
    status: string;
    createdAt: string;
}

export default function VendorWalletPage() {
    const [balance, setBalance] = useState(0);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [withdrawAmount, setWithdrawAmount] = useState("");
    const { token } = useAuth();

    useEffect(() => {
        const fetchWallet = async () => {
            try {
                const res = await fetch("http://localhost:5000/api/wallet", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const data = await res.json();
                setBalance(data.balance);
                setTransactions(data.transactions);
            } catch (error) {
                console.error("Failed to fetch wallet", error);
            } finally {
                setLoading(false);
            }
        };

        if (token) {
            fetchWallet();
        }
    }, [token]);

    const handleWithdraw = async () => {
        try {
            const res = await fetch("http://localhost:5000/api/wallet/withdraw", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ amount: Number(withdrawAmount) }),
            });

            if (res.ok) {
                alert("Withdrawal requested successfully!");
                setWithdrawAmount("");
                fetchWallet(); // Refresh
            } else {
                const data = await res.json();
                alert(data.message || "Withdrawal failed");
            }
        } catch (error) {
            console.error("Failed to withdraw", error);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Wallet & Payouts</h1>
                    <p className="text-slate-500 dark:text-slate-400">Manage your earnings and withdrawals</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Balance Card */}
                <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg md:col-span-2">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center">
                            <DollarSign className="w-5 h-5" />
                        </div>
                        <span className="text-slate-300 font-medium">Available Balance</span>
                    </div>
                    <div className="text-4xl font-bold mb-6">${balance.toFixed(2)}</div>

                    <div className="bg-white/10 p-4 rounded-lg flex items-center gap-4">
                        <Input
                            type="number"
                            placeholder="Amount to withdraw"
                            className="bg-transparent border-white/20 text-white placeholder:text-white/50 focus:border-white"
                            value={withdrawAmount}
                            onChange={(e) => setWithdrawAmount(e.target.value)}
                        />
                        <Button
                            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-none"
                            onClick={handleWithdraw}
                            disabled={!withdrawAmount || Number(withdrawAmount) <= 0 || Number(withdrawAmount) > balance}
                        >
                            Withdraw
                        </Button>
                    </div>
                </div>

                {/* Stats / Info */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Payout Schedule</h3>
                    <p className="text-sm text-slate-500 mb-4">
                        Withdrawals are processed within 24-48 hours. Minimum withdrawal amount is $50.00.
                    </p>
                    <div className="text-xs text-slate-400">
                        Next payout batch: <span className="text-slate-900 dark:text-white font-medium">Tomorrow, 10:00 AM</span>
                    </div>
                </div>
            </div>

            {/* Transactions */}
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                    <h3 className="font-semibold text-slate-900 dark:text-white">Transaction History</h3>
                </div>

                {loading ? (
                    <div className="p-8 text-center text-slate-500">Loading transactions...</div>
                ) : transactions.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">No transactions yet.</div>
                ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-700">
                        {transactions.map((tx) => (
                            <div key={tx._id} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center
                    ${tx.type === 'credit' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                        {tx.type === 'credit' ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                                    </div>
                                    <div>
                                        <div className="font-medium text-slate-900 dark:text-white">{tx.description}</div>
                                        <div className="text-xs text-slate-500">{new Date(tx.createdAt).toLocaleDateString()}</div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className={`font-medium ${tx.type === 'credit' ? 'text-green-600' : 'text-slate-900 dark:text-white'}`}>
                                        {tx.type === 'credit' ? '+' : '-'}${tx.amount.toFixed(2)}
                                    </div>
                                    <div className="text-xs text-slate-500 capitalize">{tx.status}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
