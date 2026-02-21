// Breadcrumb component for better navigation and SEO
'use client';

import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';

interface BreadcrumbItem {
    label: string;
    href: string;
}

interface BreadcrumbProps {
    items: BreadcrumbItem[];
    className?: string;
}

export default function Breadcrumb({ items, className = '' }: BreadcrumbProps) {
    // Generate structured data for breadcrumbs
    const structuredData = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
            },
            ...items.map((item, index) => ({
                '@type': 'ListItem',
                position: index + 2,
                name: item.label,
                item: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}${item.href}`,
            })),
        ],
    };

    return (
        <>
            {/* Structured data */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
            />

            {/* Visible breadcrumb */}
            <nav aria-label="Breadcrumb" className={`flex items-center space-x-2 text-sm ${className}`}>
                <Link
                    href="/"
                    className="flex items-center text-gray-600 hover:text-blue-600 transition-colors"
                >
                    <Home className="w-4 h-4" />
                </Link>

                {items.map((item, index) => (
                    <div key={item.href} className="flex items-center space-x-2">
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                        {index === items.length - 1 ? (
                            <span className="font-medium text-gray-900" aria-current="page">
                                {item.label}
                            </span>
                        ) : (
                            <Link
                                href={item.href}
                                className="text-gray-600 hover:text-blue-600 transition-colors"
                            >
                                {item.label}
                            </Link>
                        )}
                    </div>
                ))}
            </nav>
        </>
    );
}
