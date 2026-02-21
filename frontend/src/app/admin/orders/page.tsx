"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";

interface OrderItem {
    product: { name: string; images: string[] };
    name: string;
    quantity: number;
    total: number;
}

interface Order {
    _id: string;
    customer: { name: string; email: string };
    vendor: { name: string; businessDetails?: { companyName: string } };
    items: OrderItem[];
    totalAmount: number;
    status: string;
    createdAt: string;
    shippingAddress: {
        city: string;
        country: string;
    };
}

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const { token } = useAuth();

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const res = await fetch("http://localhost:5000/api/orders/myorders", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (!res.ok) {
                    console.error("Failed to fetch orders:", res.status);
                    setOrders([]);
                    return;
                }

                const data = await res.json();
                // Ensure data is an array
                if (Array.isArray(data)) {
                    setOrders(data);
                } else {
                    console.error("Invalid data format:", data);
                    setOrders([]);
                }
            } catch (error) {
                console.error("Failed to fetch orders", error);
                setOrders([]);
            } finally {
                setLoading(false);
            }
        };

        if (token) {
            fetchOrders();
        }
    }, [token]);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Global Order Overview</h1>
                    <p className="text-slate-500 dark:text-slate-400">Monitor all marketplace orders</p>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center gap-4">
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input placeholder="Search orders..." className="pl-9" />
                    </div>
                </div>

                {loading ? (
                    <div className="p-8 text-center text-slate-500">Loading orders...</div>
                ) : orders.length === 0 ? (
                    <div className="p-16 text-center text-slate-500">No orders found.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-slate-500 uppercase bg-slate-50 dark:bg-slate-900/50">
                                <tr>
                                    <th className="px-6 py-3">Order ID</th>
                                    <th className="px-6 py-3">Customer</th>
                                    <th className="px-6 py-3">Vendor</th>
                                    <th className="px-6 py-3">Total</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3 text-right">Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((order) => (
                                    <tr key={order._id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                        <td className="px-6 py-4 font-medium">#{order._id.slice(-6)}</td>
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-slate-900 dark:text-white">{order.customer?.name || "Unknown"}</div>
                                            <div className="text-xs text-slate-500">{order.shippingAddress?.city}, {order.shippingAddress?.country}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-slate-900 dark:text-white">
                                                {order.vendor?.businessDetails?.companyName || order.vendor?.name || "Unknown"}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 font-medium">${order.totalAmount.toFixed(2)}</td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                        ${order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                                                    order.status === 'shipped' ? 'bg-blue-100 text-blue-800' :
                                                        order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                                            'bg-yellow-100 text-yellow-800'}`}>
                                                {order.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right text-slate-500">
                                            {new Date(order.createdAt).toLocaleDateString()}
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
