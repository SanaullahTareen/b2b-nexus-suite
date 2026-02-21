"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AuthLayout from "@/components/auth/AuthLayout";
import { Building2, ShoppingBag, User, Mail, Lock, Building, FileText } from "lucide-react";
import { motion } from "framer-motion";

export default function RegisterPage() {
    const [role, setRole] = useState<"customer" | "vendor">("customer");
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        companyName: "",
        taxId: "",
    });
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const { register } = useAuth();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        const payload = {
            ...formData,
            role,
            businessDetails: role === "vendor" ? {
                companyName: formData.companyName,
                taxId: formData.taxId,
            } : undefined,
        };

        const res = await register(payload);

        if (!res.success) {
            setError(res.message || "Registration failed");
            setIsLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Create Business Account"
            subtitle="Join Senel Express to start trading"
        >
            <motion.div
                className="space-y-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
            >
                {/* Role Selection */}
                <div className="grid grid-cols-2 gap-4">
                    <motion.button
                        type="button"
                        onClick={() => setRole("customer")}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-3 ${role === "customer"
                                ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20 shadow-lg"
                                : "border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600"
                            }`}
                    >
                        <ShoppingBag className={`w-8 h-8 ${role === "customer" ? "text-blue-600" : "text-gray-500"}`} />
                        <span className={`font-semibold ${role === "customer" ? "text-blue-600" : "text-gray-600 dark:text-gray-400"}`}>
                            Buyer
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 text-center">
                            Source products wholesale
                        </span>
                    </motion.button>

                    <motion.button
                        type="button"
                        onClick={() => setRole("vendor")}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-3 ${role === "vendor"
                                ? "border-purple-600 bg-purple-50 dark:bg-purple-900/20 shadow-lg"
                                : "border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600"
                            }`}
                    >
                        <Building2 className={`w-8 h-8 ${role === "vendor" ? "text-purple-600" : "text-gray-500"}`} />
                        <span className={`font-semibold ${role === "vendor" ? "text-purple-600" : "text-gray-600 dark:text-gray-400"}`}>
                            Supplier
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 text-center">
                            Sell products wholesale
                        </span>
                    </motion.button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-red-50 dark:bg-red-900/20 border-2 border-red-500 text-red-600 dark:text-red-400 p-4 rounded-lg text-sm text-center font-medium"
                        >
                            {error}
                        </motion.div>
                    )}

                    <Input
                        label="Full Name"
                        id="name"
                        placeholder="John Doe"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        leftIcon={<User className="w-5 h-5" />}
                    />

                    <Input
                        label="Business Email"
                        id="email"
                        type="email"
                        placeholder="name@company.com"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        leftIcon={<Mail className="w-5 h-5" />}
                    />

                    <Input
                        label="Password"
                        id="password"
                        type="password"
                        placeholder="Create a strong password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        leftIcon={<Lock className="w-5 h-5" />}
                        helperText="Must be at least 8 characters"
                    />

                    {role === "vendor" && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="space-y-5"
                        >
                            <Input
                                label="Company Name"
                                id="companyName"
                                placeholder="Senel Trading Ltd"
                                value={formData.companyName}
                                onChange={handleChange}
                                required
                                leftIcon={<Building className="w-5 h-5" />}
                            />

                            <Input
                                label="Tax ID / VAT Number"
                                id="taxId"
                                placeholder="Enter your tax ID"
                                value={formData.taxId}
                                onChange={handleChange}
                                required
                                leftIcon={<FileText className="w-5 h-5" />}
                            />
                        </motion.div>
                    )}

                    <Button
                        type="submit"
                        variant="premium"
                        size="lg"
                        fullWidth
                        isLoading={isLoading}
                    >
                        {isLoading ? "Creating Account..." : "Create Account"}
                    </Button>

                    <p className="text-xs text-center text-gray-500 dark:text-gray-400">
                        By creating an account, you agree to our{' '}
                        <Link href="#" className="text-blue-600 hover:text-blue-700 dark:text-blue-400">Terms of Service</Link>
                        {' '}and{' '}
                        <Link href="#" className="text-blue-600 hover:text-blue-700 dark:text-blue-400">Privacy Policy</Link>
                    </p>
                </form>
            </motion.div>

            <div className="mt-8 text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    Already have an account?{' '}
                    <Link href="/login" className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors">
                        Sign In
                    </Link>
                </p>
            </div>
        </AuthLayout>
    );
}
