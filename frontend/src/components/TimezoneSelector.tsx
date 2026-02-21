"use client";

import { useState } from 'react';
import { Globe, Check } from 'lucide-react';
import { TIMEZONES, getCurrentTimezone } from '@/lib/timezones';

interface TimezoneSelectorProps {
    value?: string;
    onChange: (timezone: string) => void;
    className?: string;
}

export default function TimezoneSelector({ value, onChange, className = '' }: TimezoneSelectorProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const currentTimezone = value || getCurrentTimezone();
    const selectedTz = TIMEZONES.find(tz => tz.value === currentTimezone) || TIMEZONES[0];

    const filteredTimezones = TIMEZONES.filter(tz =>
        tz.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tz.value.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleSelect = (tzValue: string) => {
        onChange(tzValue);
        setIsOpen(false);
        setSearchTerm('');
    };

    return (
        <div className={`relative ${className}`}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg hover:border-slate-400 dark:hover:border-slate-500 transition-colors"
            >
                <Globe className="w-4 h-4 text-slate-500" />
                <span className="flex-1 text-left text-sm text-slate-700 dark:text-slate-300">
                    {selectedTz.label}
                </span>
                <svg
                    className={`w-4 h-4 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {isOpen && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsOpen(false)}
                    />
                    <div className="absolute top-full mt-2 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-50 max-h-96 overflow-hidden flex flex-col">
                        {/* Search */}
                        <div className="p-3 border-b border-slate-200 dark:border-slate-700">
                            <input
                                type="text"
                                placeholder="Search timezones..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                autoFocus
                            />
                        </div>

                        {/* Timezone List */}
                        <div className="overflow-y-auto">
                            {filteredTimezones.length === 0 ? (
                                <div className="px-4 py-8 text-center text-sm text-slate-500">
                                    No timezones found
                                </div>
                            ) : (
                                filteredTimezones.map((tz) => (
                                    <button
                                        key={tz.value}
                                        type="button"
                                        onClick={() => handleSelect(tz.value)}
                                        className={`w-full px-4 py-2.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-between ${tz.value === currentTimezone
                                            ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400'
                                            : 'text-slate-700 dark:text-slate-300'
                                            }`}
                                    >
                                        <span>{tz.label}</span>
                                        {tz.value === currentTimezone && (
                                            <Check className="w-4 h-4" />
                                        )}
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
