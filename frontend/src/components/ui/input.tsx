'use client';

import * as React from "react";
import { cn } from "@/lib/utils";
import { Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';

export interface InputProps
    extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    helperText?: string;
    prefix?: string;
    suffix?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
    ({ className, type, label, error, leftIcon, rightIcon, helperText, prefix, suffix, ...props }, ref) => {
        const [showPassword, setShowPassword] = React.useState(false);
        const [isFocused, setIsFocused] = React.useState(false);

        const inputType = type === 'password' && showPassword ? 'text' : type;

        return (
            <div className="w-full">
                {label && (
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        {label}
                    </label>
                )}

                <div className="relative">
                    {prefix && (
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 font-medium z-10">
                            {prefix}
                        </div>
                    )}

                    {leftIcon && !prefix && (
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 z-10">
                            {leftIcon}
                        </div>
                    )}

                    <motion.input
                        type={inputType}
                        className={cn(
                            "flex h-12 w-full rounded-lg border-2 bg-background px-4 py-3 text-sm transition-all duration-300 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-400 dark:placeholder:text-gray-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 shadow-sm",
                            (leftIcon || prefix) && "pl-11",
                            (rightIcon || type === 'password' || suffix) && "pr-11",
                            error
                                ? "border-red-500 focus-visible:border-red-600 focus-visible:ring-4 focus-visible:ring-red-100 dark:focus-visible:ring-red-900/30"
                                : isFocused
                                    ? "border-blue-500 ring-4 ring-blue-100 dark:ring-blue-900/30"
                                    : "border-input hover:border-primary/50",
                            className
                        )}
                        ref={ref}
                        onFocus={(e) => {
                            setIsFocused(true);
                            props.onFocus?.(e);
                        }}
                        onBlur={(e) => {
                            setIsFocused(false);
                            props.onBlur?.(e);
                        }}
                        animate={{ scale: isFocused ? 1.01 : 1 }}
                        transition={{ duration: 0.2 }}
                        {...props}
                    />

                    {suffix && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 font-medium">
                            {suffix}
                        </div>
                    )}

                    {type === 'password' && !suffix && (
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors focus:outline-none"
                            tabIndex={-1}
                        >
                            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                    )}

                    {rightIcon && type !== 'password' && !suffix && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500">
                            {rightIcon}
                        </div>
                    )}
                </div>

                {error && (
                    <motion.p
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center gap-1"
                    >
                        <span className="inline-block">⚠</span>
                        {error}
                    </motion.p>
                )}

                {helperText && !error && (
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{helperText}</p>
                )}
            </div>
        );
    }
);
Input.displayName = "Input";

export { Input };

