'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    hover?: boolean;
    glass?: boolean;
    gradient?: boolean;
    padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

export const Card: React.FC<CardProps> = ({
    children,
    className = '',
    hover = false,
    glass = false,
    gradient = false,
    padding = 'lg',
}) => {
    const paddingStyles = {
        none: '',
        sm: 'p-3',
        md: 'p-4',
        lg: 'p-6',
        xl: 'p-8',
    };

    const baseStyles = `rounded-2xl transition-all duration-300 ${paddingStyles[padding]}`;

    const cardStyles = glass
        ? 'glass-dark border border-white/10'
        : gradient
            ? 'bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 border border-gray-200 dark:border-gray-800'
            : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-lg';

    return (
        <motion.div
            whileHover={hover ? { y: -5, boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' } : {}}
            className={cn(baseStyles, cardStyles, className)}
        >
            {children}
        </motion.div>
    );
};
