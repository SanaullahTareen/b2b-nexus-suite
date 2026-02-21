"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, ShoppingCart } from "lucide-react";
import { useState, useEffect } from "react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import Header from "@/components/layout/Header";

interface Product {
    _id: string;
    name: string;
    category: string;
    priceTiers: { minQty: number; price: number }[];
    images: string[];
    vendor: { _id: string; name: string };
    moq: number;
    status: string;
}

export default function ShopPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const { addItem } = useCart();
    const { token } = useAuth();
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const res = await fetch("http://localhost:5000/api/products", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (!res.ok) {
                    console.error("Failed to fetch products:", res.status);
                    setProducts([]);
                    return;
                }

                const data = await res.json();
                console.log("Fetched products:", data);

                // Ensure data is an array
                const productsArray = Array.isArray(data) ? data : (data.products || []);

                // Filter only approved products
                const approvedProducts = productsArray.filter((p: Product) => p.status === 'approved');
                console.log("Approved products:", approvedProducts);

                setProducts(approvedProducts);
            } catch (error) {
                console.error("Failed to fetch products", error);
                setProducts([]);
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, [token]);

    const filteredProducts = products.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.vendor.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === "All" || product.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const handleAddToCart = (product: Product) => {
        addItem({
            productId: product._id,
            name: product.name,
            price: product.priceTiers[0].price, // Default to base price
            quantity: product.moq, // Default to MOQ
            image: product.images[0] || "",
            vendorId: product.vendor._id,
            moq: product.moq,
        });
        alert("Added to cart!");
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
            <Header />
            <main className="max-w-7xl mx-auto px-6 py-8">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Marketplace</h1>
                        <p className="text-slate-500 dark:text-slate-400">Browse wholesale products from verified suppliers</p>
                    </div>
                    <div className="flex gap-2 w-full md:w-auto">
                        <div className="relative flex-1 md:w-80">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                placeholder="Search products..."
                                className="pl-9 bg-white dark:bg-slate-800"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <Link href="/checkout">
                            <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white gap-2">
                                <ShoppingCart className="w-4 h-4" />
                                View Cart
                            </Button>
                        </Link>
                    </div>
                </div>

                {/* Categories */}
                <div className="flex gap-2 overflow-x-auto pb-4 mb-6 scrollbar-hide">
                    {["All", "Electronics", "Clothing", "Home & Garden", "Industrial", "Beauty"].map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${selectedCategory === cat
                                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300"
                                }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="text-center py-12 text-slate-500">Loading products...</div>
                ) : filteredProducts.length === 0 ? (
                    <div className="text-center py-16">
                        <Package className="w-16 h-16 mx-auto mb-4 text-slate-300 dark:text-slate-600" />
                        <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">No products found</h3>
                        <p className="text-slate-500 mb-4">Try adjusting your search or filters.</p>
                        <div className="max-w-md mx-auto mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                            <p className="text-sm text-blue-800 dark:text-blue-200">
                                <strong>Note:</strong> Products added by vendors need admin approval before they appear in the marketplace.
                                If you're a vendor, your products are pending admin review.
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {filteredProducts.map((product) => (
                            <div key={product._id} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden hover:shadow-md transition-shadow group">
                                <div className="aspect-square bg-slate-100 dark:bg-slate-700 relative overflow-hidden">
                                    {product.images[0] ? (
                                        /* eslint-disable-next-line @next/next/no-img-element */
                                        <img
                                            src={product.images[0]}
                                            alt={product.name}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                                            No Image
                                        </div>
                                    )}
                                    <div className="absolute top-2 right-2 bg-white/90 dark:bg-slate-900/90 px-2 py-1 rounded text-xs font-medium">
                                        MOQ: {product.moq}
                                    </div>
                                </div>
                                <div className="p-4">
                                    <h3 className="font-semibold text-lg text-slate-900 dark:text-white mb-1">{product.name}</h3>
                                    <p className="text-sm text-slate-500 mb-3">{product.category}</p>

                                    <div className="space-y-2 mb-4">
                                        {product.priceTiers.slice(0, 2).map((tier, i) => (
                                            <div key={i} className="flex justify-between text-sm">
                                                <span className="text-slate-500">{tier.minQty}+ units</span>
                                                <span className="font-medium text-slate-900 dark:text-white">${tier.price}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <Button
                                        className="w-full bg-slate-900 hover:bg-slate-800 text-white"
                                        onClick={() => handleAddToCart(product)}
                                    >
                                        Add to Cart
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
