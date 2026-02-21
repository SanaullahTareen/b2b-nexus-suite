'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Shield, Lock, Eye, Database, UserCheck, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function PrivacyPage() {
    const privacyCards = [
        {
            icon: Lock,
            title: 'Data Encryption',
            description: 'All your data is encrypted both in transit and at rest using industry-standard protocols.'
        },
        {
            icon: Eye,
            title: 'Transparency',
            description: 'We are transparent about what data we collect and how we use it.'
        },
        {
            icon: UserCheck,
            title: 'Your Control',
            description: 'You have full control over your personal data and can request deletion at any time.'
        },
        {
            icon: Bell,
            title: 'Updates',
            description: 'We will notify you of any significant changes to our privacy policy.'
        }
    ];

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
                <div className="container mx-auto px-6 max-w-6xl">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center mb-12"
                    >
                        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-white mb-6 shadow-2xl">
                            <Shield className="w-10 h-10" />
                        </div>
                        <h1 className="text-5xl md:text-6xl font-bold mb-4">
                            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                Privacy Policy
                            </span>
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400">
                            Last Updated: November 30, 2025
                        </p>
                    </motion.div>

                    {/* Trust Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                        {privacyCards.map((item, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <Card className="p-6 text-center hover:scale-105 transition-transform">
                                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white mb-4">
                                        <item.icon className="w-7 h-7" />
                                    </div>
                                    <h3 className="font-bold text-lg mb-2 text-gray-900 dark:text-white">{item.title}</h3>
                                    <p className="text-gray-600 dark:text-gray-400 text-sm">{item.description}</p>
                                </Card>
                            </motion.div>
                        ))}
                    </div>

                    {/* Main Content */}
                    <Card className="p-8 md:p-12">
                        <div className="prose prose-lg dark:prose-invert max-w-none">
                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">Introduction</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    Senel Express ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our B2B marketplace platform.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">1. Information We Collect</h2>

                                <h3 className="text-xl font-semibold mb-3 text-gray-800 dark:text-gray-200">Personal Information</h3>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    We collect information that you provide directly to us, including:
                                </p>
                                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 ml-4 mb-4">
                                    <li>Name, email address, and phone number</li>
                                    <li>Business information (company name, tax ID, business address)</li>
                                    <li>Payment information and billing details</li>
                                    <li>Account credentials (username and password)</li>
                                    <li>Profile information and preferences</li>
                                </ul>

                                <h3 className="text-xl font-semibold mb-3 text-gray-800 dark:text-gray-200">Automatically Collected Information</h3>
                                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 ml-4">
                                    <li>IP address and device information</li>
                                    <li>Browser type and operating system</li>
                                    <li>Usage data and analytics</li>
                                    <li>Cookies and similar tracking technologies</li>
                                    <li>Transaction history and order details</li>
                                </ul>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">2. How We Use Your Information</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    We use the information we collect to:
                                </p>
                                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 ml-4">
                                    <li>Provide, maintain, and improve our services</li>
                                    <li>Process transactions and send transaction notifications</li>
                                    <li>Respond to your comments, questions, and customer service requests</li>
                                    <li>Send you technical notices, updates, and security alerts</li>
                                    <li>Communicate with you about products, services, and events</li>
                                    <li>Monitor and analyze trends, usage, and activities</li>
                                    <li>Detect, prevent, and address fraud and security issues</li>
                                    <li>Comply with legal obligations</li>
                                </ul>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">3. Information Sharing and Disclosure</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    We may share your information in the following circumstances:
                                </p>
                                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 ml-4">
                                    <li><strong>With Vendors:</strong> Order information is shared with vendors to fulfill purchases</li>
                                    <li><strong>With Service Providers:</strong> Third-party service providers who perform services on our behalf</li>
                                    <li><strong>For Legal Reasons:</strong> When required by law or to protect our rights</li>
                                    <li><strong>Business Transfers:</strong> In connection with a merger, acquisition, or sale of assets</li>
                                    <li><strong>With Your Consent:</strong> When you explicitly agree to share information</li>
                                </ul>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">4. Data Security</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    We implement appropriate technical and organizational measures to protect your information, including:
                                </p>
                                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 ml-4">
                                    <li>Encryption of data in transit and at rest (TLS/SSL)</li>
                                    <li>Regular security audits and vulnerability assessments</li>
                                    <li>Access controls and authentication mechanisms</li>
                                    <li>Secure data storage and backup procedures</li>
                                    <li>Employee training on data protection</li>
                                </ul>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">5. Your Rights and Choices</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    You have the following rights regarding your personal information:
                                </p>
                                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 ml-4">
                                    <li><strong>Access:</strong> Request access to your personal data</li>
                                    <li><strong>Correction:</strong> Update or correct inaccurate information</li>
                                    <li><strong>Deletion:</strong> Request deletion of your personal data</li>
                                    <li><strong>Portability:</strong> Receive a copy of your data in a structured format</li>
                                    <li><strong>Opt-Out:</strong> Unsubscribe from marketing communications</li>
                                    <li><strong>Restriction:</strong> Restrict processing of your personal data</li>
                                </ul>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">6. Cookies and Tracking Technologies</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    We use cookies and similar tracking technologies to:
                                </p>
                                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 ml-4">
                                    <li>Remember your preferences and settings</li>
                                    <li>Analyze site traffic and usage patterns</li>
                                    <li>Personalize content and advertisements</li>
                                    <li>Improve security and prevent fraud</li>
                                </ul>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mt-4">
                                    You can control cookies through your browser settings. Note that disabling cookies may affect functionality.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">7. Data Retention</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    We retain your personal information for as long as necessary to fulfill the purposes outlined in this Privacy Policy, unless a longer retention period is required by law. When we no longer need your information, we will securely delete or anonymize it.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">8. International Data Transfers</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    Your information may be transferred to and processed in countries other than your country of residence. We ensure appropriate safeguards are in place to protect your information in accordance with this Privacy Policy.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">9. Children's Privacy</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    Our services are not intended for individuals under the age of 18. We do not knowingly collect personal information from children. If you believe we have collected information from a child, please contact us immediately.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">10. Changes to This Privacy Policy</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the new Privacy Policy on this page and updating the "Last Updated" date. Your continued use of our services after such changes constitutes acceptance of the updated policy.
                                </p>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">11. GDPR Compliance</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    For users in the European Economic Area (EEA), we comply with the General Data Protection Regulation (GDPR). You have additional rights including:
                                </p>
                                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 ml-4">
                                    <li>Right to object to processing</li>
                                    <li>Right to lodge a complaint with a supervisory authority</li>
                                    <li>Right to withdraw consent at any time</li>
                                </ul>
                            </section>

                            <section className="mb-8">
                                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">12. Contact Us</h2>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                    If you have any questions or concerns about this Privacy Policy or our data practices, please contact us:
                                </p>
                                <div className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 p-6 rounded-lg border border-blue-200 dark:border-blue-800">
                                    <p className="text-gray-700 dark:text-gray-300 mb-3">
                                        <strong>Data Protection Officer</strong><br />
                                        Email: privacy@senelexpress.com<br />
                                        Phone: +1 (555) 123-4567<br />
                                        Address: 123 Business Street, San Francisco, CA 94105
                                    </p>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        We aim to respond to all privacy-related inquiries within 30 days.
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
                        <Link href="/terms" className="hover:text-blue-400 transition-colors">Terms of Service</Link>
                        <Link href="/help" className="hover:text-blue-400 transition-colors">Help Center</Link>
                        <Link href="/pricing" className="hover:text-blue-400 transition-colors">Pricing</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
