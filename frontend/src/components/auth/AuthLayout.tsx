'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Star, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

const AuthLayout = ({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) => {
    return (
        <div className="min-h-screen w-full flex bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 dark:from-gray-900 dark:via-blue-950 dark:to-purple-950">
            {/* Left Side - Visual & Testimonial */}
            <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-blue-600 to-purple-600 text-white p-12 flex-col justify-between overflow-hidden">
                <div className="absolute inset-0 z-0">
                    <div className="absolute inset-0 bg-grid-white/10"></div>
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-600/40 via-blue-600 to-blue-800"></div>
                </div>

                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative z-10"
                >
                    <div className="flex items-center gap-3 mb-8">
                        <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center text-white font-bold text-2xl shadow-lg border border-white/30">
                            S
                        </div>
                        <span className="text-2xl font-bold tracking-tight">Senel Express</span>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="relative z-10 max-w-lg"
                >
                    <div className="mb-6 flex gap-1">
                        {[...Array(5)].map((_, i) => (
                            <Star key={i} className="w-6 h-6 fill-blue-500 text-blue-500" />
                        ))}
                    </div>
                    <blockquote className="text-2xl md:text-3xl font-semibold leading-relaxed mb-6">
                        "Senel Express has completely transformed how we source products. The tiered pricing and verified vendors give us the confidence to scale rapidly."
                    </blockquote>
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center font-bold text-xl border-2 border-white/30">
                            JD
                        </div>
                        <div>
                            <div className="font-bold text-lg">John Davis</div>
                            <div className="text-blue-100 text-sm">Procurement Director, TechCorp</div>
                        </div>
                    </div>

                    <div className="mt-12 grid grid-cols-2 gap-6">
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                            <div className="flex items-center gap-2 text-white/80 mb-2">
                                <TrendingUp className="w-5 h-5" />
                                <span className="text-sm font-medium">Growth</span>
                            </div>
                            <div className="text-3xl font-bold">200%</div>
                            <div className="text-blue-100 text-sm">Year-over-year</div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                            <div className="flex items-center gap-2 text-white/80 mb-2">
                                <Star className="w-5 h-5" />
                                <span className="text-sm font-medium">Rating</span>
                            </div>
                            <div className="text-3xl font-bold">4.9/5</div>
                            <div className="text-blue-100 text-sm">From 10K+ reviews</div>
                        </div>
                    </div>
                </motion.div>

                <div className="relative z-10 text-sm text-blue-100">
                    &copy; {new Date().getFullYear()} Senel Express. All rights reserved.
                </div>
            </div>

            {/* Right Side - Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative">
                <Link
                    href="/"
                    className="absolute top-8 left-8 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white flex items-center gap-2 text-sm font-medium transition-all hover:gap-3"
                >
                    <ArrowLeft className="w-4 h-4" /> Back to Home
                </Link>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full max-w-md space-y-8"
                >
                    <div className="text-center lg:text-left">
                        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
                            {title}
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 text-lg">{subtitle}</p>
                    </div>

                    <div className="bg-white dark:bg-gray-900 p-8 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800">
                        {children}
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default AuthLayout;
