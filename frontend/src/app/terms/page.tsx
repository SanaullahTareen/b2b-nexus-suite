'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function TermsPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 dark:from-gray-900 dark:via-blue-950 dark:to-purple-950">
            {/* Header */}
            <motion.header
                initial={{ y: -100 }}
                animate={{ y: 0 }}
                className="fixed top-0 w-full z-50 glass border-b border-white/10"
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                    <Link href="/">
                        <div className="flex items-center gap-3 cursor-pointer">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg">
                                S
                            </div>
                            <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Senel Express</span>
                        </div>
                    </Link>
                    <div className="flex items-center gap-4">
                        <Link href="/login">
                            <Button variant="ghost" className="text-gray-700 dark:text-gray-300">
                                Sign In
                            </Button>
                        </Link>
                        <Link href="/register">
                            <Button variant="premium" size="lg">
                                Get Started
                            </Button>
                        </Link>
                    </div>
                </div>
            </motion.header>

            {/* Content */}
            <section className="pt-32 pb-20">
                <div className="container mx-auto px-6 max-w-4xl">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center mb-12"
                    >
                        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-white mb-6 shadow-2xl">
                            <FileText className="w-10 h-10" />
                        </div>
                        <h1 className="text-5xl md:text-6xl font-bold mb-4">
                            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                Terms of Service
                            </span>
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400">
                            Last Updated: November 30, 2025
                        </p>
                    </motion.div>

                    <Card className="p-8 md:p-12">
                        <div className="prose prose-lg dark:prose-invert max-w-none">
                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">1. Acceptance of Terms</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    By accessing and using Senel Express ("Service"), you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">2. Use License</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    Permission is granted to temporarily access the materials (information or software) on Senel Express for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:
                                </p>
                                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 ml-4">
                                    <li>Modify or copy the materials</li>
                                    <li>Use the materials for any commercial purpose</li>
                                    <li>Attempt to decompile or reverse engineer any software</li>
                                    <li>Remove any copyright or other proprietary notations</li>
                                    <li>Transfer the materials to another person or "mirror" the materials on any other server</li>
                                </ul>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">3. User Accounts</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    When you create an account with us, you must provide accurate, complete, and current information. Failure to do so constitutes a breach of the Terms. You are responsible for safeguarding your account password and for any activities or actions under your account.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">4. Transactions and Payment</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    All transactions on Senel Express are subject to verification. We reserve the right to refuse or cancel any order for any reason. Prices and availability of products are subject to change without notice. Payment must be received before we process your order.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">5. Vendor Responsibilities</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    Vendors on our platform must:
                                </p>
                                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 ml-4">
                                    <li>Provide accurate product descriptions and pricing</li>
                                    <li>Fulfill orders in a timely manner</li>
                                    <li>Maintain appropriate inventory levels</li>
                                    <li>Comply with all applicable laws and regulations</li>
                                    <li>Handle customer service inquiries professionally</li>
                                </ul>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">6. Prohibited Activities</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    You may not use our service to:
                                </p>
                                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 ml-4">
                                    <li>Engage in fraudulent activities</li>
                                    <li>Violate any laws or regulations</li>
                                    <li>Infringe upon intellectual property rights</li>
                                    <li>Transmit harmful code or malware</li>
                                    <li>Harass or harm other users</li>
                                    <li>Manipulate prices or engage in price fixing</li>
                                </ul>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">7. Intellectual Property</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    The Service and its original content, features, and functionality are owned by Senel Express and are protected by international copyright, trademark, patent, trade secret, and other intellectual property laws.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">8. Limitation of Liability</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    In no event shall Senel Express or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use the materials on Senel Express.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">9. Termination</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    We may terminate or suspend your account immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms. Upon termination, your right to use the Service will immediately cease.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">10. Changes to Terms</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    We reserve the right to modify or replace these Terms at any time. If a revision is material, we will try to provide at least 30 days' notice prior to any new terms taking effect.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">11. Contact Us</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    If you have any questions about these Terms, please contact us at:
                                </p>
                                <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg">
                                    <p className="text-gray-700 dark:text-gray-300">
                                        Email: legal@senelexpress.com<br />
                                        Phone: +1 (555) 123-4567<br />
                                        Address: 123 Business Street, San Francisco, CA 94105
                                    </p>
                                </div>
                            </section>
                        </div>
                    </Card>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-gray-900 text-gray-300 py-16 border-t border-gray-800">
                <div className="container mx-auto px-6 text-center">
                    <div className="flex items-center justify-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-xl">
                            S
                        </div>
                        <span className="text-2xl font-bold text-white">Senel Express</span>
                    </div>
                    <p className="text-gray-400 mb-4">
                        © {new Date().getFullYear()} Senel Express. All rights reserved.
                    </p>
                    <div className="flex justify-center gap-6 text-sm">
                        <Link href="/privacy" className="hover:text-blue-400 transition-colors">Privacy Policy</Link>
                        <Link href="/help" className="hover:text-blue-400 transition-colors">Help Center</Link>
                        <Link href="/pricing" className="hover:text-blue-400 transition-colors">Pricing</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
