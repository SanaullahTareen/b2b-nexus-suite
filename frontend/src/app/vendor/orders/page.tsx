"use client";

import { Button } from "@/components/ui/button";
import { Search, CheckCircle, Truck, Clock, X } from "lucide-react";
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
    items: OrderItem[];
    totalAmount: number;
    status: string;
    createdAt: string;
    shippingAddress: {
        city: string;
        country: string;
    };
    shippingDetails?: {
        carrier: string;
        trackingNumber: string;
    };
}

export default function VendorOrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const { token } = useAuth();
    const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
    const [shippingForm, setShippingForm] = useState({ carrier: "", trackingNumber: "" });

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

    const handleStatusUpdate = async (id: string, status: string, details?: { carrier: string; trackingNumber: string }) => {
        try {
            const res = await fetch(`http://localhost:5000/api/orders/${id}/status`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ status, shippingDetails: details }),
            });

            if (res.ok) {
                setOrders(orders.map(o => o._id === id ? { ...o, status, shippingDetails: details } : o));
                setSelectedOrder(null);
                setShippingForm({ carrier: "", trackingNumber: "" });
            }
        } catch (error) {
            console.error("Failed to update status", error);
        }
    };

    const openShippingModal = (orderId: string) => {
        setSelectedOrder(orderId);
    };

    return (
        <div className="space-y-6 relative">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Order Management</h1>
                    <p className="text-slate-500 dark:text-slate-400">Process and fulfill customer orders</p>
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
                                    <th className="px-6 py-3">Items</th>
                                    <th className="px-6 py-3">Total</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((order) => (
                                    <tr key={order._id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                        <td className="px-6 py-4 font-medium">#{order._id.slice(-6)}</td>
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-slate-900 dark:text-white">{order.customer.name}</div>
                                            <div className="text-xs text-slate-500">{order.shippingAddress.city}, {order.shippingAddress.country}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-slate-900 dark:text-white">{order.items.length} items</div>
                                            <div className="text-xs text-slate-500 truncate max-w-[150px]">
                                                {order.items.map(i => i.name).join(", ")}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 font-medium">${order.totalAmount.toFixed(2)}</td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                        ${order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                                                    order.status === 'shipped' ? 'bg-blue-100 text-blue-800' :
                                                        'bg-yellow-100 text-yellow-800'}`}>
                                                {order.status === 'delivered' ? <CheckCircle className="w-3 h-3" /> :
                                                    order.status === 'shipped' ? <Truck className="w-3 h-3" /> :
                                                        <Clock className="w-3 h-3" />}
                                                {order.status}
                                            </span>
                                            {order.shippingDetails && (
                                                <div className="text-xs text-slate-500 mt-1">
                                                    {order.shippingDetails.carrier}: {order.shippingDetails.trackingNumber}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {order.status === 'pending' && (
                                                <Button size="sm" onClick={() => openShippingModal(order._id)}>
                                                    Mark Shipped
                                                </Button>
                                            )}
                                            {order.status === 'shipped' && (
                                                <Button size="sm" variant="outline" onClick={() => handleStatusUpdate(order._id, "delivered")}>
                                                    Mark Delivered
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Shipping Modal */}
            {selectedOrder && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-lg w-full max-w-md">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Shipping Details</h2>
                            <button onClick={() => setSelectedOrder(null)} className="text-slate-500 hover:text-slate-700">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium mb-1 block">Carrier</label>
                                <Input
                                    placeholder="e.g. FedEx, UPS"
                                    value={shippingForm.carrier}
                                    onChange={(e) => setShippingForm({ ...shippingForm, carrier: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium mb-1 block">Tracking Number</label>
                                <Input
                                    placeholder="e.g. 1Z999..."
                                    value={shippingForm.trackingNumber}
                                    onChange={(e) => setShippingForm({ ...shippingForm, trackingNumber: e.target.value })}
                                />
                            </div>
                            <div className="flex justify-end gap-2 mt-6">
                                <Button variant="outline" onClick={() => setSelectedOrder(null)}>Cancel</Button>
                                <Button
                                    onClick={() => handleStatusUpdate(selectedOrder, "shipped", shippingForm)}
                                    disabled={!shippingForm.carrier || !shippingForm.trackingNumber}
                                >
                                    Confirm Shipment
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
