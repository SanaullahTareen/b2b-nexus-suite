"use client";

import { Button } from "@/components/ui/button";
import { Plus, Package, Search, MoreHorizontal, AlertCircle } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";

interface Product {
    _id: string;
    name: string;
    category: string;
    priceTiers: { minQty: number; price: number }[];
    stock: number;
    status: string;
    images: string[];
}

export default function VendorProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const { token } = useAuth();

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const res = await fetch("http://localhost:5000/api/products/vendor", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const data = await res.json();
                // Ensure data is an array
                if (Array.isArray(data)) {
                    setProducts(data);
                } else if (data.products && Array.isArray(data.products)) {
                    setProducts(data.products);
                } else {
                    setProducts([]);
                }
            } catch (error) {
                console.error("Failed to fetch products", error);
                setProducts([]);
            } finally {
                setLoading(false);
            }
        };

        if (token) {
            fetchProducts();
        }
    }, [token]);

    return (
        <div className="space-y-6">
            {/* Pending Products Notice */}
            {products.some(p => p.status === 'pending') && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
                        <div>
                            <h3 className="font-medium text-yellow-900 dark:text-yellow-200 mb-1">
                                Products Pending Approval
                            </h3>
                            <p className="text-sm text-yellow-800 dark:text-yellow-300">
                                You have {products.filter(p => p.status === 'pending').length} product(s) awaiting admin approval.
                                They will appear in the marketplace once approved.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Products</h1>
                    <p className="text-slate-500 dark:text-slate-400">Manage your product catalog</p>
                </div>
                <Link href="/vendor/products/new">
                    <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white gap-2">
                        <Plus className="w-4 h-4" />
                        Add Product
                    </Button>
                </Link>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center gap-4">
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input placeholder="Search products..." className="pl-9" />
                    </div>
                </div>

                {loading ? (
                    <div className="p-8 text-center text-slate-500">Loading products...</div>
                ) : products.length === 0 ? (
                    <div className="p-16 text-center flex flex-col items-center justify-center">
                        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                            <Package className="w-8 h-8 text-slate-400" />
                        </div>
                        <h3 className="text-lg font-medium text-slate-900 dark:text-white">No products found</h3>
                        <p className="text-slate-500 max-w-sm mt-2 mb-6">
                            Get started by adding your first product to the marketplace.
                        </p>
                        <Link href="/vendor/products/new">
                            <Button variant="outline">Add Product</Button>
                        </Link>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-slate-500 uppercase bg-slate-50 dark:bg-slate-900/50">
                                <tr>
                                    <th className="px-6 py-3">Product</th>
                                    <th className="px-6 py-3">Category</th>
                                    <th className="px-6 py-3">Price Range</th>
                                    <th className="px-6 py-3">Stock</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product) => (
                                    <tr key={product._id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-slate-200 dark:bg-slate-700 rounded-md flex items-center justify-center overflow-hidden">
                                                    {product.images[0] ? (
                                                        /* eslint-disable-next-line @next/next/no-img-element */
                                                        <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <Package className="w-5 h-5 text-slate-400" />
                                                    )}
                                                </div>
                                                <div className="font-medium text-slate-900 dark:text-white">{product.name}</div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-slate-500">{product.category}</td>
                                        <td className="px-6 py-4 font-medium">
                                            ${product.priceTiers[0]?.price} - ${product.priceTiers[product.priceTiers.length - 1]?.price}
                                        </td>
                                        <td className="px-6 py-4">{product.stock}</td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                        ${product.status === 'approved' ? 'bg-green-100 text-green-800' :
                                                    product.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                                        'bg-blue-100 text-blue-800'}`}>
                                                {product.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <Button variant="ghost" size="icon">
                                                <MoreHorizontal className="w-4 h-4" />
                                            </Button>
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
