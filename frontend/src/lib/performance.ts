// Performance monitoring utility
'use client';

import { useEffect } from 'react';

interface PerformanceMetrics {
    FCP?: number; // First Contentful Paint
    LCP?: number; // Largest Contentful Paint
    FID?: number; // First Input Delay
    CLS?: number; // Cumulative Layout Shift
    TTFB?: number; // Time to First Byte
}

export function reportWebVitals(metric: any) {
    const { name, value, id } = metric;

    // Send to analytics endpoint
    if (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT) {
        fetch(process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                name,
                value,
                id,
                url: window.location.href,
                timestamp: Date.now(),
            }),
        }).catch((error) => {
            console.error('Failed to send web vitals:', error);
        });
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
        console.log(`${name}: ${value}`);
    }
}

export function usePerformanceMonitoring() {
    useEffect(() => {
        if (typeof window === 'undefined') return;

        // Get navigation timing
        const perfData = window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;

        if (perfData) {
            const metrics: PerformanceMetrics = {
                TTFB: perfData.responseStart - perfData.requestStart,
            };

            console.log('Navigation Timing:', {
                'DNS Lookup': perfData.domainLookupEnd - perfData.domainLookupStart,
                'TCP Connection': perfData.connectEnd - perfData.connectStart,
                'Request Time': perfData.responseStart - perfData.requestStart,
                'Response Time': perfData.responseEnd - perfData.responseStart,
                'DOM Processing': perfData.domContentLoadedEventEnd - perfData.responseEnd,
                'Load Complete': perfData.loadEventEnd - perfData.loadEventStart,
                'Total Load Time': perfData.loadEventEnd - perfData.fetchStart,
            });
        }

        // Monitor long tasks
        if ('PerformanceObserver' in window) {
            try {
                const longTaskObserver = new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) {
                        if (entry.duration > 50) { // Tasks longer than 50ms
                            console.warn('Long Task Detected:', {
                                duration: entry.duration,
                                startTime: entry.startTime,
                            });
                        }
                    }
                });

                longTaskObserver.observe({ entryTypes: ['longtask'] });

                return () => {
                    longTaskObserver.disconnect();
                };
            } catch (e) {
                // Some browsers don't support longtask
            }
        }
    }, []);
}

// Resource timing analysis
export function analyzeResourceTiming() {
    if (typeof window === 'undefined') return;

    const resources = window.performance.getEntriesByType('resource') as PerformanceResourceTiming[];

    const analysis = {
        totalResources: resources.length,
        totalSize: 0,
        totalDuration: 0,
        byType: {} as Record<string, { count: number; duration: number }>,
    };

    resources.forEach((resource) => {
        const type = resource.initiatorType;
        const duration = resource.duration;

        if (!analysis.byType[type]) {
            analysis.byType[type] = { count: 0, duration: 0 };
        }

        analysis.byType[type].count++;
        analysis.byType[type].duration += duration;
        analysis.totalDuration += duration;

        // Get transfer size if available
        if ('transferSize' in resource) {
            analysis.totalSize += (resource as any).transferSize;
        }
    });

    console.log('Resource Timing Analysis:', analysis);

    return analysis;
}

// Cache performance metrics
export class CacheMonitor {
    private static hits = 0;
    private static misses = 0;

    static recordHit() {
        this.hits++;
    }

    static recordMiss() {
        this.misses++;
    }

    static getStats() {
        const total = this.hits + this.misses;
        const hitRate = total > 0 ? (this.hits / total) * 100 : 0;

        return {
            hits: this.hits,
            misses: this.misses,
            total,
            hitRate: `${hitRate.toFixed(2)}%`,
        };
    }

    static reset() {
        this.hits = 0;
        this.misses = 0;
    }
}
