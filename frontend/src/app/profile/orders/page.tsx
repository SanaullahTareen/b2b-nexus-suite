"use client";

import { Button } from "@/components/ui/button";
import { Package, CheckCircle, Truck, Clock } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import Header from "@/components/layout/Header";

interface OrderItem {
    product: { name: string; images: string[] };
    name: string;
    quantity: number;
    total: number;
}

interface Order {
    _id: string;
    vendor: { name: string; businessDetails?: { companyName: string } };
    items: OrderItem[];
    totalAmount: number;
    status: string;
    createdAt: string;
    shippingDetails?: {
        carrier: string;
        trackingNumber: string;
    };
}

export default function CustomerOrdersPage() {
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
                const data = await res.json();
                setOrders(data);
            } catch (error) {
                console.error("Failed to fetch orders", error);
            } finally {
                setLoading(false);
            }
        };

        if (token) {
            fetchOrders();
        }
    }, [token]);

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
            <Header />
            <main className="max-w-7xl mx-auto px-6 py-8">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white">My Orders</h1>
                    <p className="text-slate-500 dark:text-slate-400">Track and manage your purchases</p>
                </div>

                {loading ? (
                    <div className="text-center py-12 text-slate-500">Loading orders...</div>
                ) : orders.length === 0 ? (
                    <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                        <Package className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">No orders yet</h3>
                        <p className="text-slate-500 mb-6">Start shopping to see your orders here.</p>
                        <Button asChild>
                            <a href="/shop">Browse Products</a>
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {orders.map((order) => (
                            <div key={order._id} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                                <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-4 justify-between items-center bg-slate-50 dark:bg-slate-900/50">
                                    <div className="flex gap-8 text-sm">
                                        <div>
                                            <div className="text-slate-500 mb-1">Order Placed</div>
                                            <div className="font-medium text-slate-900 dark:text-white">{new Date(order.createdAt).toLocaleDateString()}</div>
                                        </div>
                                        <div>
                                            <div className="text-slate-500 mb-1">Total</div>
                                            <div className="font-medium text-slate-900 dark:text-white">${order.totalAmount.toFixed(2)}</div>
                                        </div>
                                        <div>
                                            <div className="text-slate-500 mb-1">Vendor</div>
                                            <div className="font-medium text-slate-900 dark:text-white">
                                                {order.vendor?.businessDetails?.companyName || order.vendor?.name || "Unknown"}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm text-slate-500">Order #{order._id.slice(-6)}</span>
                                    </div>
                                </div>

                                <div className="p-6">
                                    <div className="flex flex-col md:flex-row gap-6">
                                        <div className="flex-1 space-y-4">
                                            {order.items.map((item, i) => (
                                                <div key={i} className="flex gap-4">
                                                    <div className="w-20 h-20 bg-slate-100 dark:bg-slate-700 rounded-md overflow-hidden flex-shrink-0">
                                                        {item.product?.images?.[0] && (
                                                            /* eslint-disable-next-line @next/next/no-img-element */
                                                            <img src={item.product.images[0]} alt={item.name} className="w-full h-full object-cover" />
                                                        )}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-medium text-slate-900 dark:text-white">{item.name}</h4>
                                                        <p className="text-sm text-slate-500">Qty: {item.quantity}</p>
                                                        <p className="text-sm font-medium mt-1">${item.total.toFixed(2)}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="w-full md:w-80 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-700 pt-6 md:pt-0 md:pl-6">
                                            <h4 className="font-semibold text-slate-900 dark:text-white mb-4">Status</h4>
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-3">
                                                    {order.status === 'delivered' ? (
                                                        <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
                                                            <CheckCircle className="w-5 h-5" />
                                                        </div>
                                                    ) : order.status === 'shipped' ? (
                                                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                                                            <Truck className="w-5 h-5" />
                                                        </div>
                                                    ) : (
                                                        <div className="w-8 h-8 rounded-full bg-yellow-100 text-yellow-600 flex items-center justify-center">
                                                            <Clock className="w-5 h-5" />
                                                        </div>
                                                    )}
                                                    <div>
                                                        <div className="font-medium capitalize text-slate-900 dark:text-white">{order.status}</div>
                                                        {order.shippingDetails && (
                                                            <div className="text-sm text-slate-500 mt-1">
                                                                {order.shippingDetails.carrier}
                                                                <br />
                                                                <span className="font-mono text-xs">{order.shippingDetails.trackingNumber}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {order.status === 'shipped' && (
                                                    <Button variant="outline" className="w-full text-xs">Track Shipment</Button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
