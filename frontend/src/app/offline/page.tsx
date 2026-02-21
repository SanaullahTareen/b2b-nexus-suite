'use client';

import React from 'react';
import Link from 'next/link';

export default function Offline() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
            <div className="max-w-md w-full text-center">
                <div className="mb-8">
                    <svg
                        className="mx-auto h-24 w-24 text-gray-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-2.83m-1.414 5.658a9 9 0 01-2.167-9.238m7.824 2.167a1 1 0 111.414 1.414m-1.414-1.414L3 3m8.293 8.293l1.414 1.414"
                        />
                    </svg>
                </div>

                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                    You're Offline
                </h1>

                <p className="text-gray-600 mb-8">
                    It looks like you've lost your internet connection. Don't worry, you can still browse some
                    cached content.
                </p>

                <div className="space-y-4">
                    <button
                        onClick={() => window.location.reload()}
                        className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                        Try Again
                    </button>

                    <Link
                        href="/"
                        className="block w-full bg-gray-200 text-gray-800 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                    >
                        Go to Homepage
                    </Link>
                </div>

                <div className="mt-8 p-4 bg-blue-50 rounded-lg">
                    <h3 className="font-semibold text-blue-900 mb-2">
                        What you can do offline:
                    </h3>
                    <ul className="text-sm text-blue-800 space-y-1 text-left">
                        <li>• View recently visited pages</li>
                        <li>• Browse cached products</li>
                        <li>• Review your cart (changes sync when online)</li>
                        <li>• View saved orders</li>
                    </ul>
                </div>

                <div className="mt-6 text-sm text-gray-500">
                    <p>
                        Your data will automatically sync when you're back online.
                    </p>
                </div>
            </div>
        </div>
    );
}
