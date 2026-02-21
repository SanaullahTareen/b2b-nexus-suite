'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Check, ArrowRight, Zap, Building2, Rocket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function PricingPage() {
    const plans = [
        {
            name: 'Starter',
            icon: <Zap className="w-8 h-8" />,
            price: 'Free',
            period: 'Forever',
            description: 'Perfect for small businesses getting started',
            color: 'from-green-500 to-emerald-500',
            features: [
                'Up to 50 products',
                'Basic analytics',
                '5% transaction fee',
                'Email support',
                'Standard shipping rates',
                'Mobile app access'
            ],
            cta: 'Get Started',
            ctaLink: '/register',
            popular: false
        },
        {
            name: 'Professional',
            icon: <Building2 className="w-8 h-8" />,
            price: '$99',
            period: 'per month',
            description: 'For growing businesses with advanced needs',
            color: 'from-blue-500 to-purple-500',
            features: [
                'Unlimited products',
                'Advanced analytics & reports',
                '2% transaction fee',
                'Priority email & chat support',
                'Discounted shipping rates',
                'API access',
                'Bulk import tools',
                'Multi-user accounts'
            ],
            cta: 'Start Free Trial',
            ctaLink: '/register',
            popular: true
        },
        {
            name: 'Enterprise',
            icon: <Rocket className="w-8 h-8" />,
            price: 'Custom',
            period: 'Contact us',
            description: 'Tailored solutions for large organizations',
            color: 'from-purple-500 to-pink-500',
            features: [
                'Everything in Professional',
                'No transaction fees',
                'Dedicated account manager',
                '24/7 phone support',
                'Custom integrations',
                'White-label options',
                'Custom payment terms',
                'SLA guarantee'
            ],
            cta: 'Contact Sales',
            ctaLink: '/contact',
            popular: false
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
                        className="text-center max-w-3xl mx-auto mb-16"
                    >
                        <h1 className="text-5xl md:text-6xl font-bold mb-6">
                            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                Simple, Transparent Pricing
                            </span>
                        </h1>
                        <p className="text-xl text-gray-600 dark:text-gray-400">
                            Choose the perfect plan for your business. All plans include a 14-day free trial.
                        </p>
                    </motion.div>

                    {/* Pricing Cards */}
                    <div className="grid md:grid-cols-3 gap-8 max-w-7xl mx-auto">
                        {plans.map((plan, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className="relative"
                            >
                                {plan.popular && (
                                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                                        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-1 rounded-full text-sm font-semibold shadow-lg">
                                            Most Popular
                                        </div>
                                    </div>
                                )}
                                <Card
                                    hover
                                    className={`h-full ${plan.popular ? 'border-2 border-blue-500 shadow-2xl' : ''}`}
                                >
                                    <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${plan.color} flex items-center justify-center text-white mb-6 shadow-lg`}>
                                        {plan.icon}
                                    </div>

                                    <h3 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
                                        {plan.name}
                                    </h3>

                                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                                        {plan.description}
                                    </p>

                                    <div className="mb-6">
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-5xl font-bold text-gray-900 dark:text-white">
                                                {plan.price}
                                            </span>
                                            {plan.period && (
                                                <span className="text-gray-500 dark:text-gray-400">
                                                    {plan.period}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <Link href={plan.ctaLink}>
                                        <Button
                                            variant={plan.popular ? 'premium' : 'outline'}
                                            size="lg"
                                            fullWidth
                                            rightIcon={<ArrowRight className="w-4 h-4" />}
                                        >
                                            {plan.cta}
                                        </Button>
                                    </Link>

                                    <div className="mt-8 space-y-4">
                                        {plan.features.map((feature, i) => (
                                            <div key={i} className="flex items-start gap-3">
                                                <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                                                    <Check className="w-3 h-3 text-white" />
                                                </div>
                                                <span className="text-gray-700 dark:text-gray-300">
                                                    {feature}
                                                </span>
                                            </div>
                                        ))}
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
                        className="mt-24 max-w-3xl mx-auto"
                    >
                        <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 text-gray-900 dark:text-white">
                            Frequently Asked Questions
                        </h2>

                        <div className="space-y-6">
                            {[
                                {
                                    q: 'Can I change my plan later?',
                                    a: 'Yes! You can upgrade or downgrade your plan at any time. Changes take effect immediately.'
                                },
                                {
                                    q: 'What payment methods do you accept?',
                                    a: 'We accept all major credit cards, PayPal, and wire transfers for Enterprise customers.'
                                },
                                {
                                    q: 'Is there a setup fee?',
                                    a: 'No, there are no setup fees or hidden charges. You only pay for your chosen plan.'
                                },
                                {
                                    q: 'What happens after the free trial?',
                                    a: 'After your 14-day trial, you\'ll be charged for your selected plan. You can cancel anytime during the trial.'
                                }
                            ].map((faq, index) => (
                                <Card key={index} className="p-6">
                                    <h3 className="text-lg font-bold mb-2 text-gray-900 dark:text-white">
                                        {faq.q}
                                    </h3>
                                    <p className="text-gray-600 dark:text-gray-400">
                                        {faq.a}
                                    </p>
                                </Card>
                            ))}
                        </div>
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
                        <Link href="/help" className="hover:text-blue-400 transition-colors">Help</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
