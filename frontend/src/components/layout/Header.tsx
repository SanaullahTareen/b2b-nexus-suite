"use client";

import { useAuth } from "@/context/AuthContext";
import { Bell, Search, User, LogOut, Settings } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Header() {
    const { user, logout } = useAuth();
    const router = useRouter();
    const [showUserMenu, setShowUserMenu] = useState(false);

    const getSettingsRoute = () => {
        if (user?.role === 'admin') return '/admin/settings';
        if (user?.role === 'vendor') return '/vendor/settings';
        return '/customer/settings';
    };

    const getProfileRoute = () => {
        if (user?.role === 'admin') return '/admin';
        if (user?.role === 'vendor') return '/vendor';
        return '/customer';
    };

    return (
        <motion.header
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            className="h-20 glass border-b border-white/10 flex items-center justify-between px-6 sticky top-0 z-40"
        >
            <div className="flex items-center bg-white/50 dark:bg-gray-800/50 border-2 border-transparent focus-within:border-blue-500 focus-within:bg-white dark:focus-within:bg-gray-900 rounded-xl px-4 py-3 w-96 transition-all duration-300 shadow-sm">
                <Search className="w-5 h-5 text-gray-400 mr-3" />
                <input
                    type="text"
                    placeholder="Search products, vendors..."
                    className="bg-transparent border-none outline-none text-sm w-full text-gray-900 dark:text-gray-100 placeholder:text-gray-400"
                />
            </div>

            <div className="flex items-center gap-4">
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="relative p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-500 hover:text-blue-600 dark:hover:text-blue-400"
                >
                    <Bell className="w-6 h-6" />
                    <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-gray-900 animate-pulse"></span>
                </motion.button>

                <div className="relative">
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setShowUserMenu(!showUserMenu)}
                        className="flex items-center gap-3 pl-4 border-l-2 border-gray-200 dark:border-gray-700"
                    >
                        <div className="text-right hidden md:block">
                            <div className="text-sm font-bold text-gray-900 dark:text-white">
                                {user?.name || "User"}
                            </div>
                            <div className="text-xs text-gray-500 capitalize font-medium">
                                {user?.role || "Guest"}
                            </div>
                        </div>
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-lg">
                            {user?.name?.charAt(0).toUpperCase() || <User className="w-6 h-6" />}
                        </div>
                    </motion.button>

                    {showUserMenu && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 py-2 z-50"
                        >
                            <button
                                onClick={() => router.push(getProfileRoute())}
                                className="w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 text-gray-700 dark:text-gray-300 transition-colors"
                            >
                                <User className="w-5 h-5" />
                                <span className="font-medium">Profile</span>
                            </button>
                            <button
                                onClick={() => router.push(getSettingsRoute())}
                                className="w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 text-gray-700 dark:text-gray-300 transition-colors"
                            >
                                <Settings className="w-5 h-5" />
                                <span className="font-medium">Settings</span>
                            </button>
                            <hr className="my-2 border-gray-200 dark:border-gray-700" />
                            <button
                                onClick={logout}
                                className="w-full px-4 py-3 text-left hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-3 text-red-600 dark:text-red-400 transition-colors font-medium"
                            >
                                <LogOut className="w-5 h-5" />
                                <span>Logout</span>
                            </button>
                        </motion.div>
                    )}
                </div>
            </div>
        </motion.header>
    );
}
