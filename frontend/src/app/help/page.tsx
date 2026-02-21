'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Search, Book, MessageCircle, Mail, Phone, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export default function HelpPage() {
    const [openFaq, setOpenFaq] = useState<number | null>(0);
    const [searchQuery, setSearchQuery] = useState('');

    const categories = [
        {
            icon: <Book className="w-6 h-6" />,
            title: 'Getting Started',
            description: 'Learn the basics of Senel Express',
            color: 'from-blue-500 to-cyan-500',
            articles: 12
        },
        {
            icon: <MessageCircle className="w-6 h-6" />,
            title: 'Account & Billing',
            description: 'Manage your account and payments',
            color: 'from-purple-500 to-pink-500',
            articles: 8
        },
        {
            icon: <Mail className="w-6 h-6" />,
            title: 'Orders & Shipping',
            description: 'Track and manage your orders',
            color: 'from-green-500 to-emerald-500',
            articles: 15
        },
        {
            icon: <Phone className="w-6 h-6" />,
            title: 'Vendor Support',
            description: 'Resources for suppliers',
            color: 'from-orange-500 to-red-500',
            articles: 10
        }
    ];

    const faqs = [
        {
            question: 'How do I create an account?',
            answer: 'Click on "Get Started" in the top right corner, choose whether you\'re a buyer or supplier, and fill in your business information. You\'ll receive a confirmation email to activate your account.'
        },
        {
            question: 'What are the transaction fees?',
            answer: 'Transaction fees vary by plan: Free plan has 5%, Professional has 2%, and Enterprise has no transaction fees. All plans include secure payment processing.'
        },
        {
            question: 'How does bulk pricing work?',
            answer: 'Vendors can set tiered pricing based on order quantity. The more you order, the lower the unit price. Volume discounts are automatically applied at checkout.'
        },
        {
            question: 'How long does shipping take?',
            answer: 'Shipping times depend on your location and the vendor. Most domestic orders arrive within 3-7 business days. International shipping typically takes 7-14 business days.'
        },
        {
            question: 'Can I return products?',
            answer: 'Yes, we have a 30-day return policy for most products. Contact the vendor directly through your order dashboard to initiate a return. Restocking fees may apply.'
        },
        {
            question: 'How do I become a verified vendor?',
            answer: 'Register as a vendor, submit your business documents (tax ID, business license), and our verification team will review your application within 2-3 business days.'
        },
        {
            question: 'Is my payment information secure?',
            answer: 'Yes, we use bank-grade encryption and comply with PCI DSS standards. We never store your full credit card information on our servers.'
        },
        {
            question: 'How do I track my order?',
            answer: 'Once your order ships, you\'ll receive a tracking number via email. You can also view tracking information in your account dashboard under "My Orders".'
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

            {/* Hero Section */}
            <section className="pt-32 pb-20">
                <div className="container mx-auto px-6">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center max-w-3xl mx-auto mb-12"
                    >
                        <h1 className="text-5xl md:text-6xl font-bold mb-6">
                            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                How Can We Help?
                            </span>
                        </h1>
                        <p className="text-xl text-gray-600 dark:text-gray-400 mb-8">
                            Search our knowledge base or browse categories below
                        </p>

                        {/* Search Bar */}
                        <div className="max-w-2xl mx-auto">
                            <Input
                                placeholder="Search for help articles..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                leftIcon={<Search className="w-5 h-5" />}
                                className="h-14 text-lg"
                            />
                        </div>
                    </motion.div>

                    {/* Categories */}
                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
                        {categories.map((category, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <Card hover className="h-full cursor-pointer group">
                                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${category.color} flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform shadow-lg`}>
                                        {category.icon}
                                    </div>
                                    <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">
                                        {category.title}
                                    </h3>
                                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                                        {category.description}
                                    </p>
                                    <div className="text-sm text-blue-600 dark:text-blue-400 font-medium">
                                        {category.articles} articles
                                    </div>
                                </Card>
                            </motion.div>
                        ))}
                    </div>

                    {/* FAQ Section */}
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="max-w-4xl mx-auto mb-20"
                    >
                        <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 text-gray-900 dark:text-white">
                            Frequently Asked Questions
                        </h2>

                        <div className="space-y-4">
                            {faqs.map((faq, index) => (
                                <Card key={index} className="overflow-hidden">
                                    <button
                                        onClick={() => setOpenFaq(openFaq === index ? null : index)}
                                        className="w-full p-6 text-left flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                                                <HelpCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                            </div>
                                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                                {faq.question}
                                            </h3>
                                        </div>
                                        {openFaq === index ? (
                                            <ChevronUp className="w-5 h-5 text-gray-500 flex-shrink-0" />
                                        ) : (
                                            <ChevronDown className="w-5 h-5 text-gray-500 flex-shrink-0" />
                                        )}
                                    </button>

                                    {openFaq === index && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            className="px-6 pb-6"
                                        >
                                            <p className="text-gray-600 dark:text-gray-400 leading-relaxed ml-14">
                                                {faq.answer}
                                            </p>
                                        </motion.div>
                                    )}
                                </Card>
                            ))}
                        </div>
                    </motion.div>

                    {/* Contact Section */}
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="max-w-4xl mx-auto"
                    >
                        <Card className="bg-gradient-to-br from-blue-600 to-purple-600 text-white p-12 text-center">
                            <h2 className="text-3xl font-bold mb-4">Still Need Help?</h2>
                            <p className="text-blue-100 mb-8 text-lg">
                                Our support team is here to assist you 24/7
                            </p>
                            <div className="flex flex-col sm:flex-row gap-4 justify-center">
                                <Button size="lg" className="bg-white text-blue-600 hover:bg-gray-100">
                                    <Mail className="w-5 h-5 mr-2" />
                                    Email Support
                                </Button>
                                <Button size="lg" variant="outline" className="border-2 border-white text-blue-600 hover:bg-white hover:text-blue-600">
                                    <MessageCircle className="w-5 h-5 mr-2" />
                                    Live Chat
                                </Button>
                            </div>
                        </Card>
                    </motion.div>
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
                        <Link href="/terms" className="hover:text-blue-400 transition-colors">Terms</Link>
                        <Link href="/privacy" className="hover:text-blue-400 transition-colors">Privacy</Link>
                        <Link href="/pricing" className="hover:text-blue-400 transition-colors">Pricing</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
