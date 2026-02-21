"use client";

import { Package, ShoppingCart, Clock, CheckCircle, Heart, Star, CreditCard, TrendingUp, Tag } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import Link from "next/link";

interface StatsCardProps {
    title: string;
    value: string;
    icon: React.ElementType;
    trend?: string;
}

const StatsCard = ({ title, value, icon: Icon, trend }: StatsCardProps) => (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between">
            <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{value}</h3>
            </div>
            <div className="p-3 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-lg">
                <Icon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
        </div>
        {trend && (
            <div className="mt-4 flex items-center text-sm">
                <span className="text-green-600 font-medium">{trend}</span>
                <span className="text-slate-500 ml-2">vs last month</span>
            </div>
        )}
    </div>
);

export default function CustomerDashboard() {
    const { user, token } = useAuth();
    const [stats, setStats] = useState({
        totalOrders: 0,
        pendingOrders: 0,
        completedOrders: 0,
        totalSpent: 0
    });
    const [recentOrders, setRecentOrders] = useState([]);
    const [savedProducts, setSavedProducts] = useState([]);
    const [recommendations, setRecommendations] = useState([]);
    const [activeDeals, setActiveDeals] = useState([]);
    const [paymentMethods, setPaymentMethods] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (token) {
            fetchDashboardData();
        }
    }, [token]);

    const fetchDashboardData = async () => {
        try {
            const response = await fetch("http://localhost:5000/api/orders/my-orders", {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (response.ok) {
                const orders = await response.json();

                // Calculate stats
                const totalOrders = orders.length;
                const pendingOrders = orders.filter((o: any) => o.status === 'pending' || o.status === 'processing').length;
                const completedOrders = orders.filter((o: any) => o.status === 'delivered').length;
                const totalSpent = orders.reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0);

                setStats({
                    totalOrders,
                    pendingOrders,
                    completedOrders,
                    totalSpent
                });

                // Get recent orders (last 5)
                setRecentOrders(orders.slice(0, 5));
            }

            // Data will come from actual API
            setSavedProducts([]);
            setRecommendations([]);
            setActiveDeals([]);
            setPaymentMethods([]);
        } catch (error) {
            console.error("Error fetching dashboard data:", error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        const statusColors: any = {
            pending: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
            processing: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
            shipped: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
            delivered: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
            cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
        };
        return statusColors[status] || 'bg-gray-100 text-gray-700';
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
            <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                        Welcome back, {user?.name}!
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                        Track your orders and manage your account
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatsCard
                        title="Total Orders"
                        value={stats.totalOrders.toString()}
                        icon={ShoppingCart}
                    />
                    <StatsCard
                        title="Pending Orders"
                        value={stats.pendingOrders.toString()}
                        icon={Clock}
                    />
                    <StatsCard
                        title="Completed Orders"
                        value={stats.completedOrders.toString()}
                        icon={CheckCircle}
                    />
                    <StatsCard
                        title="Total Spent"
                        value={`$${stats.totalSpent.toFixed(2)}`}
                        icon={Package}
                    />
                </div>

                {/* Active Promotions */}
                {activeDeals.length > 0 && (
                    <div className="lg:col-span-3 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30 p-6 rounded-xl border border-blue-200 dark:border-blue-800">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                            <Tag className="w-5 h-5 text-blue-600" />
                            Active Deals & Promotions
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {activeDeals.map((deal: any) => (
                                <div key={deal.id} className="bg-white dark:bg-slate-800 p-4 rounded-lg">
                                    <div className="flex items-start justify-between mb-2">
                                        <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-lg flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-xs">
                                            {deal.discount}
                                        </div>
                                        <span className="text-xs px-2 py-1 bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300 rounded-full">
                                            {deal.expiry}
                                        </span>
                                    </div>
                                    <p className="text-sm font-medium text-slate-900 dark:text-white">{deal.title}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Order Tracking Quick View */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5" />
                        Order Tracking
                    </h2>
                    {recentOrders.filter((o: any) => o.status !== 'delivered' && o.status !== 'cancelled').length === 0 ? (
                        <div className="text-center py-8 text-slate-500">
                            <Package className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                            <p>No active shipments</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {recentOrders.filter((o: any) => o.status !== 'delivered' && o.status !== 'cancelled').slice(0, 3).map((order: any) => (
                                <div key={order._id} className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                                    <div className="flex items-center justify-between mb-3">
                                        <p className="font-medium text-slate-900 dark:text-white">
                                            Order #{order._id.slice(-6).toUpperCase()}
                                        </p>
                                        <span className={`text-xs px-3 py-1 rounded-full ${getStatusColor(order.status)}`}>
                                            {order.status}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 mb-2">
                                        <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                            <div className={`h-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all ${order.status === 'pending' ? 'w-1/4' :
                                                order.status === 'processing' ? 'w-1/2' :
                                                    order.status === 'shipped' ? 'w-3/4' : 'w-full'
                                                }`}></div>
                                        </div>
                                    </div>
                                    <p className="text-xs text-slate-500">
                                        Estimated delivery: {new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString()}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Saved/Favorite Products */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Heart className="w-5 h-5 text-red-500" />
                            Saved Items
                        </h2>
                        <Link href="/shop" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium">
                            View All
                        </Link>
                    </div>
                    {savedProducts.length === 0 ? (
                        <div className="text-center py-8">
                            <Heart className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                            <p className="text-sm text-slate-600 dark:text-slate-400">No saved items yet</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {savedProducts.map((product: any) => (
                                <div key={product.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-lg"></div>
                                        <div>
                                            <p className="font-medium text-slate-900 dark:text-white text-sm">{product.name}</p>
                                            <p className="text-sm text-blue-600 dark:text-blue-400 font-semibold">${product.price}</p>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-1">
                                        {product.inStock ? (
                                            <span className="text-xs px-2 py-1 bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300 rounded-full">
                                                In Stock
                                            </span>
                                        ) : (
                                            <span className="text-xs px-2 py-1 bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300 rounded-full">
                                                Out of Stock
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Recommendations */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Star className="w-5 h-5 text-blue-500" />
                            Recommended For You
                        </h2>
                        <Link href="/shop" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium">
                            See More
                        </Link>
                    </div>
                    {recommendations.length === 0 ? (
                        <div className="text-center py-8">
                            <Star className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                            <p className="text-sm text-slate-600 dark:text-slate-400">No recommendations yet</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {recommendations.map((product: any) => (
                                <div key={product.id} className="bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg hover:shadow-md transition-shadow cursor-pointer">
                                    <div className="w-full h-24 bg-slate-200 dark:bg-slate-700 rounded-lg mb-2"></div>
                                    <p className="font-medium text-slate-900 dark:text-white text-sm mb-1 line-clamp-2">{product.name}</p>
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm text-blue-600 dark:text-blue-400 font-semibold">${product.price}</p>
                                        <div className="flex items-center gap-1">
                                            <Star className="w-3 h-3 fill-blue-500 text-blue-500" />
                                            <span className="text-xs text-slate-600 dark:text-slate-400">{product.rating}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Payment Methods */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <CreditCard className="w-5 h-5" />
                            Payment Methods
                        </h2>
                        <button className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium">
                            + Add New
                        </button>
                    </div>
                    {paymentMethods.length === 0 ? (
                        <div className="text-center py-8">
                            <CreditCard className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                            <p className="text-sm text-slate-600 dark:text-slate-400">No payment methods added</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {paymentMethods.map((method: any) => (
                                <div key={method.id} className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="font-medium text-slate-900 dark:text-white text-sm">
                                            {method.type} •••• {method.last4}
                                        </p>
                                        {method.isDefault && (
                                            <span className="text-xs px-2 py-1 bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 text-blue-700 dark:text-blue-300 rounded-full">
                                                Default
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500">Expires {method.expiry}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Recent Orders */}
                    <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent Orders</h2>
                            <Link
                                href="/profile/orders"
                                className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                            >
                                View All
                            </Link>
                        </div>

                        {recentOrders.length === 0 ? (
                            <div className="text-center py-12">
                                <ShoppingCart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                                <p className="text-slate-500 dark:text-slate-400 mb-4">
                                    No orders yet
                                </p>
                                <Link
                                    href="/shop"
                                    className="inline-block px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg transition-colors"
                                >
                                    Start Shopping
                                </Link>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {recentOrders.map((order: any) => (
                                    <div
                                        key={order._id}
                                        className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg hover:shadow-md transition-shadow"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-lg flex items-center justify-center">
                                                <Package className="w-6 h-6 text-slate-600 dark:text-slate-300" />
                                            </div>
                                            <div>
                                                <p className="font-medium text-slate-900 dark:text-white">
                                                    Order #{order._id.slice(-6).toUpperCase()}
                                                </p>
                                                <p className="text-sm text-slate-500">
                                                    {new Date(order.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-medium text-slate-900 dark:text-white mb-1">
                                                ${order.totalAmount?.toFixed(2) || '0.00'}
                                            </p>
                                            <span className={`text-xs px-3 py-1 rounded-full ${getStatusColor(order.status)}`}>
                                                {order.status}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Quick Actions */}
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Quick Actions</h2>
                        <div className="space-y-3">
                            <Link
                                href="/shop"
                                className="block w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg transition-colors text-center font-medium"
                            >
                                Browse Products
                            </Link>
                            <Link
                                href="/profile/orders"
                                className="block w-full px-4 py-3 bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors text-center font-medium"
                            >
                                View All Orders
                            </Link>
                            <Link
                                href="/help"
                                className="block w-full px-4 py-3 bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors text-center font-medium"
                            >
                                Customer Support
                            </Link>
                        </div>

                        <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                                Account Info
                            </h3>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Email:</span>
                                    <span className="text-slate-900 dark:text-white">{user?.email}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Role:</span>
                                    <span className="text-slate-900 dark:text-white capitalize">{user?.role}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
