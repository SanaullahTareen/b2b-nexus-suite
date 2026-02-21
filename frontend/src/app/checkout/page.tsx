"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft, CreditCard } from "lucide-react";
import Link from "next/link";

export default function CheckoutPage() {
    const { items, totalAmount, clearCart } = useCart();
    const { token } = useAuth();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [address, setAddress] = useState({
        address: "",
        city: "",
        postalCode: "",
        country: "",
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setAddress({ ...address, [e.target.id]: e.target.value });
    };

    const handlePlaceOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const payload = {
                items: items.map(item => ({
                    product: item.productId,
                    quantity: item.quantity,
                })),
                shippingAddress: address,
            };

            const res = await fetch("http://localhost:5000/api/orders", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });

            if (res.ok) {
                clearCart();
                alert("Order placed successfully!");
                router.push("/shop"); // Redirect to shop or order history
            } else {
                const data = await res.json();
                alert(data.message || "Failed to place order");
            }
        } catch (error) {
            console.error(error);
            alert("Error placing order");
        } finally {
            setIsLoading(false);
        }
    };

    if (items.length === 0) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 p-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Your cart is empty</h2>
                <Link href="/shop">
                    <Button>Browse Products</Button>
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto">
                <div className="mb-8">
                    <Link href="/shop" className="flex items-center text-sm text-slate-500 hover:text-slate-700">
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back to Shop
                    </Link>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white mt-4">Checkout</h1>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    {/* Order Summary */}
                    <div className="space-y-6">
                        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Order Summary</h2>
                            <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                                {items.map((item) => (
                                    <div key={item.productId} className="flex gap-4 py-4 border-b border-slate-100 dark:border-slate-700 last:border-0">
                                        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-700 rounded-md overflow-hidden flex-shrink-0">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="font-medium text-slate-900 dark:text-white">{item.name}</h3>
                                            <div className="text-sm text-slate-500">Qty: {item.quantity}</div>
                                        </div>
                                        <div className="font-medium text-slate-900 dark:text-white">
                                            ${(item.price * item.quantity).toFixed(2)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-700">
                                <div className="flex justify-between text-lg font-bold text-slate-900 dark:text-white">
                                    <span>Total</span>
                                    <span>${totalAmount.toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Shipping Form */}
                    <div>
                        <form onSubmit={handlePlaceOrder} className="space-y-6">
                            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                                    <CreditCard className="w-5 h-5 text-amber-600" />
                                    Shipping Details
                                </h2>

                                <div className="space-y-2">
                                    <label htmlFor="address" className="text-sm font-medium">Address</label>
                                    <Input id="address" value={address.address} onChange={handleChange} required placeholder="123 Main St" />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label htmlFor="city" className="text-sm font-medium">City</label>
                                        <Input id="city" value={address.city} onChange={handleChange} required placeholder="New York" />
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="postalCode" className="text-sm font-medium">Postal Code</label>
                                        <Input id="postalCode" value={address.postalCode} onChange={handleChange} required placeholder="10001" />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label htmlFor="country" className="text-sm font-medium">Country</label>
                                    <Input id="country" value={address.country} onChange={handleChange} required placeholder="United States" />
                                </div>
                            </div>

                            <Button
                                type="submit"
                                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-6 text-lg"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                        Processing Order...
                                    </>
                                ) : (
                                    `Pay $${totalAmount.toFixed(2)}`
                                )}
                            </Button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
