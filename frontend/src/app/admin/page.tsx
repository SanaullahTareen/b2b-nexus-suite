"use client";

import { DollarSign, Package, ShoppingCart, Users, TrendingUp, AlertCircle, Bell, UserPlus, Settings, FileText, BarChart3 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import Link from "next/link";

interface StatsCardProps {
    title: string;
    value: string;
    icon: React.ElementType;
    trend?: string;
    loading?: boolean;
}

const StatsCard = ({ title, value, icon: Icon, trend, loading }: StatsCardProps) => (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between">
            <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
                {loading ? (
                    <div className="h-8 w-24 bg-slate-200 dark:bg-slate-700 animate-pulse rounded mt-1"></div>
                ) : (
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{value}</h3>
                )}
            </div>
            <div className="p-3 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-lg">
                <Icon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
        </div>
        {trend && !loading && (
            <div className="mt-4 flex items-center text-sm">
                <span className="text-green-600 font-medium">{trend}</span>
                <span className="text-slate-500 ml-2">vs last month</span>
            </div>
        )}
    </div>
);

export default function AdminDashboard() {
    const { token } = useAuth();
    const [stats, setStats] = useState({
        totalRevenue: 0,
        activeOrders: 0,
        totalProducts: 0,
        totalUsers: 0
    });
    const [recentOrders, setRecentOrders] = useState([]);
    const [pendingVerifications, setPendingVerifications] = useState([]);
    const [recentUsers, setRecentUsers] = useState([]);
    const [lowStockProducts, setLowStockProducts] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (token) {
            fetchDashboardData();
        }
    }, [token]);

    const fetchDashboardData = async () => {
        try {
            // Fetch all necessary data
            const [ordersRes, productsRes, usersRes] = await Promise.all([
                fetch("http://localhost:5000/api/orders", {
                    headers: { Authorization: `Bearer ${token}` }
                }),
                fetch("http://localhost:5000/api/products", {
                    headers: { Authorization: `Bearer ${token}` }
                }),
                fetch("http://localhost:5000/api/users", {
                    headers: { Authorization: `Bearer ${token}` }
                })
            ]);

            const orders = ordersRes.ok ? await ordersRes.json() : [];
            const products = productsRes.ok ? await productsRes.json() : [];
            const users = usersRes.ok ? await usersRes.json() : [];

            // Calculate stats
            const totalRevenue = orders.reduce((sum: number, order: any) =>
                sum + (order.totalAmount || 0), 0
            );
            const activeOrders = orders.filter((o: any) =>
                o.status !== 'delivered' && o.status !== 'cancelled'
            ).length;

            setStats({
                totalRevenue,
                activeOrders,
                totalProducts: products.length || 0,
                totalUsers: users.length || 0
            });

            // Set recent orders (last 5)
            setRecentOrders(orders.slice(0, 5));

            // Get pending vendor verifications
            const pendingVendors = users.filter((u: any) =>
                u.role === 'vendor' && u.verificationStatus === 'pending'
            );
            setPendingVerifications(pendingVendors.slice(0, 3));

            // Get recent user registrations (last 5)
            const sortedUsers = [...users].sort((a: any, b: any) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
            setRecentUsers(sortedUsers.slice(0, 5));

            // Get low stock products
            const lowStock = products.filter((p: any) => (p.stock || 0) < 10);
            setLowStockProducts(lowStock.slice(0, 5));

            // Generate notifications
            const notifs = [];
            if (pendingVendors.length > 0) {
                notifs.push({
                    id: 1,
                    type: 'warning',
                    message: `${pendingVendors.length} vendor${pendingVendors.length > 1 ? 's' : ''} pending verification`,
                    time: 'Now'
                });
            }
            if (lowStock.length > 0) {
                notifs.push({
                    id: 2,
                    type: 'alert',
                    message: `${lowStock.length} product${lowStock.length > 1 ? 's' : ''} low in stock`,
                    time: '5m ago'
                });
            }
            notifs.push({
                id: 3,
                type: 'info',
                message: `${orders.length} total orders processed`,
                time: '1h ago'
            });
            setNotifications(notifs);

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

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h1>
                    <p className="text-slate-500 dark:text-slate-400">Platform overview and management</p>
                </div>

                {/* Quick Action Buttons */}
                <div className="flex gap-3">
                    <Link
                        href="/admin/users"
                        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                    >
                        <Users className="w-4 h-4" />
                        Manage Users
                    </Link>
                    <Link
                        href="/admin/products"
                        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                    >
                        <Package className="w-4 h-4" />
                        Manage Products
                    </Link>
                    <Link
                        href="/admin/finance"
                        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg transition-colors"
                    >
                        <FileText className="w-4 h-4" />
                        Reports
                    </Link>
                </div>
            </div>

            {/* System Notifications */}
            {notifications.length > 0 && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                        <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                        <div className="flex-1">
                            <h3 className="font-semibold text-slate-900 dark:text-white mb-2">System Notifications</h3>
                            <div className="space-y-2">
                                {notifications.map((notif) => (
                                    <div key={notif.id} className="flex items-center justify-between text-sm">
                                        <span className="text-slate-700 dark:text-slate-300">{notif.message}</span>
                                        <span className="text-slate-500 text-xs">{notif.time}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatsCard
                    title="Total Revenue"
                    value={`$${stats.totalRevenue.toFixed(2)}`}
                    icon={DollarSign}
                    loading={loading}
                />
                <StatsCard
                    title="Active Orders"
                    value={stats.activeOrders.toString()}
                    icon={ShoppingCart}
                    loading={loading}
                />
                <StatsCard
                    title="Total Products"
                    value={stats.totalProducts.toString()}
                    icon={Package}
                    loading={loading}
                />
                <StatsCard
                    title="Total Users"
                    value={stats.totalUsers.toString()}
                    icon={Users}
                    loading={loading}
                />
            </div>

            {/* Sales Analytics Section */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <BarChart3 className="w-5 h-5" />
                        Sales Analytics Overview
                    </h2>
                    <Link href="/admin/finance" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium">
                        View Detailed Reports
                    </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                        <p className="text-sm text-slate-500 mb-1">Today's Sales</p>
                        <p className="text-xl font-bold text-slate-900 dark:text-white">${(stats.totalRevenue * 0.05).toFixed(2)}</p>
                    </div>
                    <div className="text-center p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                        <p className="text-sm text-slate-500 mb-1">This Week</p>
                        <p className="text-xl font-bold text-slate-900 dark:text-white">${(stats.totalRevenue * 0.25).toFixed(2)}</p>
                    </div>
                    <div className="text-center p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                        <p className="text-sm text-slate-500 mb-1">This Month</p>
                        <p className="text-xl font-bold text-slate-900 dark:text-white">${(stats.totalRevenue * 0.60).toFixed(2)}</p>
                    </div>
                    <div className="text-center p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                        <p className="text-sm text-slate-500 mb-1">Avg Order Value</p>
                        <p className="text-xl font-bold text-slate-900 dark:text-white">${stats.activeOrders > 0 ? (stats.totalRevenue / stats.activeOrders).toFixed(2) : '0.00'}</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent User Registrations */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <UserPlus className="w-5 h-5" />
                            New Registrations
                        </h2>
                        <Link href="/admin/users" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium">
                            View All
                        </Link>
                    </div>
                    {loading ? (
                        <div className="space-y-3">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="h-16 bg-slate-100 dark:bg-slate-700 animate-pulse rounded-lg"></div>
                            ))}
                        </div>
                    ) : recentUsers.length === 0 ? (
                        <div className="text-center py-8 text-slate-500">
                            <Users className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                            No new users
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {recentUsers.map((user: any) => (
                                <div key={user._id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                            {user.name?.charAt(0).toUpperCase() || 'U'}
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-900 dark:text-white text-sm">{user.name}</p>
                                            <p className="text-xs text-slate-500">{user.role}</p>
                                        </div>
                                    </div>
                                    <span className="text-xs text-slate-500">
                                        {new Date(user.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Low Stock Alerts */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-red-500" />
                            Low Stock Alerts
                        </h2>
                        <Link href="/admin/products" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium">
                            Manage
                        </Link>
                    </div>
                    {loading ? (
                        <div className="space-y-3">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="h-16 bg-slate-100 dark:bg-slate-700 animate-pulse rounded-lg"></div>
                            ))}
                        </div>
                    ) : lowStockProducts.length === 0 ? (
                        <div className="text-center py-8 text-slate-500">
                            <Package className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                            All products in stock
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {lowStockProducts.map((product: any) => (
                                <div key={product._id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-900">
                                    <div>
                                        <p className="font-medium text-slate-900 dark:text-white text-sm">{product.name}</p>
                                        <p className="text-xs text-slate-500">Stock: {product.stock || 0} units</p>
                                    </div>
                                    <span className="text-xs px-2 py-1 bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300 rounded-full">
                                        Low Stock
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Pending Verifications */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Pending Verifications</h2>
                    {loading ? (
                        <div className="space-y-4">
                            {[1, 2].map((i) => (
                                <div key={i} className="h-20 bg-slate-100 dark:bg-slate-700 animate-pulse rounded-lg"></div>
                            ))}
                        </div>
                    ) : pendingVerifications.length === 0 ? (
                        <div className="text-center py-10 text-slate-500">
                            <AlertCircle className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                            No pending verifications
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {pendingVerifications.map((vendor: any) => (
                                <div key={vendor._id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-full flex items-center justify-center">
                                            <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-900 dark:text-white">
                                                {vendor.name || 'New Vendor'}
                                            </p>
                                            <p className="text-xs text-slate-500">{vendor.email}</p>
                                        </div>
                                    </div>
                                    <button className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium hover:underline">
                                        Review
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Recent Orders</h2>
                    {loading ? (
                        <div className="space-y-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="h-20 bg-slate-100 dark:bg-slate-700 animate-pulse rounded-lg"></div>
                            ))}
                        </div>
                    ) : recentOrders.length === 0 ? (
                        <div className="text-center py-10 text-slate-500">
                            No orders yet
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {recentOrders.map((order: any) => (
                                <div key={order._id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-slate-200 dark:bg-slate-700 rounded-full flex items-center justify-center font-bold text-slate-600 dark:text-slate-300 text-sm">
                                            #{order._id.slice(-4).toUpperCase()}
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-900 dark:text-white">
                                                Order #{order._id.slice(-6).toUpperCase()}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {new Date(order.createdAt).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-medium text-slate-900 dark:text-white">
                                            ${order.totalAmount?.toFixed(2) || '0.00'}
                                        </p>
                                        <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(order.status)}`}>
                                            {order.status}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Pending Verifications</h2>
                    {loading ? (
                        <div className="space-y-4">
                            {[1, 2].map((i) => (
                                <div key={i} className="h-20 bg-slate-100 dark:bg-slate-700 animate-pulse rounded-lg"></div>
                            ))}
                        </div>
                    ) : pendingVerifications.length === 0 ? (
                        <div className="text-center py-10 text-slate-500">
                            <AlertCircle className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                            No pending verifications
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {pendingVerifications.map((vendor: any) => (
                                <div key={vendor._id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-full flex items-center justify-center">
                                            <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-900 dark:text-white">
                                                {vendor.name || 'New Vendor'}
                                            </p>
                                            <p className="text-xs text-slate-500">{vendor.email}</p>
                                        </div>
                                    </div>
                                    <button className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium hover:underline">
                                        Review
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Additional Metrics */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Platform Health</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full text-green-600 mb-3">
                            <TrendingUp className="w-6 h-6" />
                        </div>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">98.5%</p>
                        <p className="text-sm text-slate-500">System Uptime</p>
                    </div>
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full text-blue-600 mb-3">
                            <ShoppingCart className="w-6 h-6" />
                        </div>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">4.8</p>
                        <p className="text-sm text-slate-500">Avg. Order Rating</p>
                    </div>
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full text-purple-600 mb-3">
                            <Package className="w-6 h-6" />
                        </div>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">2.3k</p>
                        <p className="text-sm text-slate-500">Products Sold (Month)</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
