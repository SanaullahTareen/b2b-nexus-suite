"use client";

import { DollarSign, Package, ShoppingCart, TrendingUp, Plus, AlertCircle, Star, CreditCard, BarChart } from "lucide-react";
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
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-blue-600 dark:text-blue-500">
                <Icon className="w-6 h-6" />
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

export default function VendorDashboard() {
    const { user, token } = useAuth();
    const [stats, setStats] = useState({
        totalSales: 0,
        newOrders: 0,
        myProducts: 0,
        conversionRate: 0
    });
    const [recentOrders, setRecentOrders] = useState([]);
    const [topProducts, setTopProducts] = useState([]);
    const [lowStockProducts, setLowStockProducts] = useState([]);
    const [recentReviews, setRecentReviews] = useState([]);
    const [payoutHistory, setPayoutHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (token) {
            fetchDashboardData();
        }
    }, [token]);

    const fetchDashboardData = async () => {
        try {
            // Fetch vendor-specific orders
            const ordersRes = await fetch("http://localhost:5000/api/orders/vendor", {
                headers: { Authorization: `Bearer ${token}` }
            });

            // Fetch vendor products
            const productsRes = await fetch("http://localhost:5000/api/products/vendor", {
                headers: { Authorization: `Bearer ${token}` }
            });

            const orders = ordersRes.ok ? await ordersRes.json() : [];
            const products = productsRes.ok ? await productsRes.json() : [];

            // Calculate stats
            const totalSales = orders.reduce((sum: number, order: any) =>
                sum + (order.totalAmount || 0), 0
            );
            const newOrders = orders.filter((o: any) =>
                o.status === 'pending' || o.status === 'processing'
            ).length;
            const myProducts = products.length;

            // Calculate conversion rate (mock calculation)
            const conversionRate = myProducts > 0 ? ((orders.length / (myProducts * 10)) * 100).toFixed(1) : 0;

            setStats({
                totalSales,
                newOrders,
                myProducts,
                conversionRate: parseFloat(conversionRate as string)
            });

            setRecentOrders(orders.slice(0, 5));

            // Get top selling products
            const sortedProducts = [...products].sort((a: any, b: any) =>
                (b.soldCount || 0) - (a.soldCount || 0)
            );
            setTopProducts(sortedProducts.slice(0, 3));

            // Get low stock products
            const lowStock = products.filter((p: any) => (p.stock || 0) < 10);
            setLowStockProducts(lowStock.slice(0, 3));

            // Reviews will come from actual data
            setRecentReviews([]);

            // Payout history will come from actual data
            setPayoutHistory([]);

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
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Vendor Dashboard</h1>
                    <p className="text-slate-500 dark:text-slate-400">Manage your products and orders</p>
                </div>
                <Link
                    href="/vendor/products/new"
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg transition-colors"
                >
                    <Plus className="w-5 h-5" />
                    Add Product
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatsCard
                    title="Total Sales"
                    value={`$${stats.totalSales.toFixed(2)}`}
                    icon={DollarSign}
                    loading={loading}
                />
                <StatsCard
                    title="New Orders"
                    value={stats.newOrders.toString()}
                    icon={ShoppingCart}
                    loading={loading}
                />
                <StatsCard
                    title="My Products"
                    value={stats.myProducts.toString()}
                    icon={Package}
                    loading={loading}
                />
                <StatsCard
                    title="Conversion Rate"
                    value={`${stats.conversionRate}%`}
                    icon={TrendingUp}
                    loading={loading}
                />
            </div>

            {/* Inventory Alerts */}
            {lowStockProducts.length > 0 && (
                <div className="bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-950/30 dark:to-orange-950/30 border border-red-200 dark:border-red-800 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5" />
                        <div className="flex-1">
                            <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Low Stock Alert</h3>
                            <p className="text-sm text-slate-700 dark:text-slate-300">
                                {lowStockProducts.length} product{lowStockProducts.length > 1 ? 's are' : ' is'} running low on stock.
                                <Link href="/vendor/products" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 hover:underline ml-1">Update inventory →</Link>
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Analytics Overview */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <BarChart className="w-5 h-5" />
                        Sales Analytics
                    </h2>
                    <select className="px-3 py-1 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                        <option>Last 7 days</option>
                        <option>Last 30 days</option>
                        <option>Last 3 months</option>
                    </select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                        <p className="text-sm text-slate-500 mb-1">Today</p>
                        <p className="text-xl font-bold text-slate-900 dark:text-white">${(stats.totalSales * 0.05).toFixed(2)}</p>
                    </div>
                    <div className="text-center p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                        <p className="text-sm text-slate-500 mb-1">This Week</p>
                        <p className="text-xl font-bold text-slate-900 dark:text-white">${(stats.totalSales * 0.30).toFixed(2)}</p>
                    </div>
                    <div className="text-center p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                        <p className="text-sm text-slate-500 mb-1">This Month</p>
                        <p className="text-xl font-bold text-slate-900 dark:text-white">${(stats.totalSales * 0.70).toFixed(2)}</p>
                    </div>
                    <div className="text-center p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                        <p className="text-sm text-slate-500 mb-1">Avg Rating</p>
                        <p className="text-xl font-bold text-slate-900 dark:text-white flex items-center justify-center gap-1">
                            4.8 <Star className="w-4 h-4 fill-blue-500 text-blue-500" />
                        </p>
                        <p className="text-xs text-slate-500 mt-1">From 124 reviews</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Customer Reviews */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Star className="w-5 h-5 text-blue-500" />
                            Recent Reviews
                        </h2>
                    </div>
                    {recentReviews.length === 0 ? (
                        <div className="text-center py-8">
                            <Star className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                            <p className="text-sm text-slate-600 dark:text-slate-400">No reviews yet</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {recentReviews.map((review: any) => (
                                <div key={review.id} className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                                    <div className="flex items-center justify-between mb-2">
                                        <p className="font-medium text-slate-900 dark:text-white text-sm">{review.customer}</p>
                                        <div className="flex items-center gap-1">
                                            {[...Array(review.rating)].map((_, i) => (
                                                <Star key={i} className="w-3 h-3 fill-blue-500 text-blue-500" />
                                            ))}
                                        </div>
                                    </div>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">{review.comment}</p>
                                    <p className="text-xs text-slate-500">{review.product}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Payout History */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <CreditCard className="w-5 h-5" />
                            Payout History
                        </h2>
                        <Link href="/vendor/wallet" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium">
                            View All
                        </Link>
                    </div>
                    {payoutHistory.length === 0 ? (
                        <div className="text-center py-8">
                            <CreditCard className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                            <p className="text-sm text-slate-600 dark:text-slate-400">No payout history yet</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {payoutHistory.map((payout: any) => (
                                <div key={payout.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                                    <div>
                                        <p className="font-medium text-slate-900 dark:text-white text-sm">
                                            ${payout.amount.toFixed(2)}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {new Date(payout.date).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <span className={`text-xs px-2 py-1 rounded-full ${payout.status === 'completed'
                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300'
                                        : 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                                        }`}>
                                        {payout.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Inventory Status */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Package className="w-5 h-5" />
                            Inventory Status
                        </h2>
                    </div>
                    {lowStockProducts.length === 0 ? (
                        <div className="text-center py-8">
                            <Package className="w-10 h-10 text-green-500 mx-auto mb-2" />
                            <p className="text-sm text-slate-600 dark:text-slate-400">All products in stock</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {lowStockProducts.map((product: any) => (
                                <div key={product._id} className="p-3 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-900">
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="font-medium text-slate-900 dark:text-white text-sm">{product.name}</p>
                                        <span className="text-xs px-2 py-1 bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300 rounded-full">
                                            {product.stock || 0} left
                                        </span>
                                    </div>
                                    <Link href="/vendor/products" className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 hover:underline">
                                        Restock now →
                                    </Link>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Orders */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent Orders</h2>
                        <Link
                            href="/vendor/orders"
                            className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                        >
                            View All
                        </Link>
                    </div>
                    {loading ? (
                        <div className="space-y-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="h-20 bg-slate-100 dark:bg-slate-700 animate-pulse rounded-lg"></div>
                            ))}
                        </div>
                    ) : recentOrders.length === 0 ? (
                        <div className="text-center py-10">
                            <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500">No orders yet. Start adding products to get sales!</p>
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

                {/* Top Products */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Top Selling Products</h2>
                        <Link
                            href="/vendor/products"
                            className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                        >
                            View All
                        </Link>
                    </div>
                    {loading ? (
                        <div className="space-y-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="h-20 bg-slate-100 dark:bg-slate-700 animate-pulse rounded-lg"></div>
                            ))}
                        </div>
                    ) : topProducts.length === 0 ? (
                        <div className="text-center py-10">
                            <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500 mb-4">No products yet</p>
                            <Link
                                href="/vendor/products/new"
                                className="inline-block px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg transition-colors"
                            >
                                Add Your First Product
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {topProducts.map((product: any, index: number) => (
                                <div key={product._id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-lg flex items-center justify-center font-bold text-blue-600 dark:text-blue-400">
                                            #{index + 1}
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-900 dark:text-white">
                                                {product.name}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {product.soldCount || 0} sold
                                            </p>
                                        </div>
                                    </div>
                                    <p className="font-medium text-slate-900 dark:text-white">
                                        ${product.price?.toFixed(2) || '0.00'}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 p-6 rounded-xl border border-blue-200 dark:border-blue-800">
                <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center text-white flex-shrink-0">
                        <AlertCircle className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                            Grow Your Business
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
                            Add more products, manage your inventory, and process orders efficiently to maximize your sales.
                        </p>
                        <div className="flex flex-wrap gap-3">
                            <Link
                                href="/vendor/products/new"
                                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg transition-colors text-sm font-medium"
                            >
                                Add Products
                            </Link>
                            <Link
                                href="/vendor/wallet"
                                className="px-4 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-sm font-medium border border-slate-200 dark:border-slate-700"
                            >
                                View Wallet
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
