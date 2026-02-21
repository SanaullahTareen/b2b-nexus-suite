// Utility functions for internationalization

/**
 * Format currency with locale-aware formatting
 */
export const formatCurrency = (
    amount: number,
    currency: string = 'USD',
    locale?: string
): string => {
    const userLocale = locale || (typeof window !== 'undefined' ? navigator.language : 'en-US');

    return new Intl.NumberFormat(userLocale, {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
};

/**
 * Format number with locale-aware formatting
 */
export const formatNumber = (
    value: number,
    locale?: string,
    options?: Intl.NumberFormatOptions
): string => {
    const userLocale = locale || (typeof window !== 'undefined' ? navigator.language : 'en-US');

    return new Intl.NumberFormat(userLocale, options).format(value);
};

/**
 * Format date with locale-aware formatting
 */
export const formatDate = (
    date: Date | string,
    locale?: string,
    options?: Intl.DateTimeFormatOptions
): string => {
    const userLocale = locale || (typeof window !== 'undefined' ? navigator.language : 'en-US');
    const dateObj = typeof date === 'string' ? new Date(date) : date;

    const defaultOptions: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        ...options
    };

    return new Intl.DateTimeFormat(userLocale, defaultOptions).format(dateObj);
};

/**
 * Format datetime with locale-aware formatting
 */
export const formatDateTime = (
    date: Date | string,
    locale?: string,
    options?: Intl.DateTimeFormatOptions
): string => {
    const userLocale = locale || (typeof window !== 'undefined' ? navigator.language : 'en-US');
    const dateObj = typeof date === 'string' ? new Date(date) : date;

    const defaultOptions: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        ...options
    };

    return new Intl.DateTimeFormat(userLocale, defaultOptions).format(dateObj);
};

/**
 * Format relative time (e.g., "2 days ago")
 */
export const formatRelativeTime = (
    date: Date | string,
    locale?: string
): string => {
    const userLocale = locale || (typeof window !== 'undefined' ? navigator.language : 'en-US');
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000);

    const rtf = new Intl.RelativeTimeFormat(userLocale, { numeric: 'auto' });

    // Less than a minute
    if (diffInSeconds < 60) {
        return rtf.format(-diffInSeconds, 'second');
    }

    // Less than an hour
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
        return rtf.format(-diffInMinutes, 'minute');
    }

    // Less than a day
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
        return rtf.format(-diffInHours, 'hour');
    }

    // Less than a month
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 30) {
        return rtf.format(-diffInDays, 'day');
    }

    // Less than a year
    const diffInMonths = Math.floor(diffInDays / 30);
    if (diffInMonths < 12) {
        return rtf.format(-diffInMonths, 'month');
    }

    // Years
    const diffInYears = Math.floor(diffInMonths / 12);
    return rtf.format(-diffInYears, 'year');
};

/**
 * Get RTL direction for languages
 */
export const isRTL = (locale: string): boolean => {
    const rtlLanguages = ['ar', 'he', 'fa', 'ur'];
    const lang = locale.split('-')[0];
    return rtlLanguages.includes(lang);
};

/**
 * Currency symbols by currency code
 */
export const getCurrencySymbol = (currency: string, locale?: string): string => {
    const userLocale = locale || (typeof window !== 'undefined' ? navigator.language : 'en-US');

    try {
        return new Intl.NumberFormat(userLocale, {
            style: 'currency',
            currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        })
            .format(0)
            .replace(/\d/g, '')
            .trim();
    } catch {
        return currency;
    }
};

/**
 * Get locale-specific decimal separator
 */
export const getDecimalSeparator = (locale?: string): string => {
    const userLocale = locale || (typeof window !== 'undefined' ? navigator.language : 'en-US');

    const numberWithDecimal = 1.1;
    const formatted = new Intl.NumberFormat(userLocale).format(numberWithDecimal);

    return formatted.charAt(1);
};

/**
 * Get locale-specific thousands separator
 */
export const getThousandsSeparator = (locale?: string): string => {
    const userLocale = locale || (typeof window !== 'undefined' ? navigator.language : 'en-US');

    const numberWithThousands = 1000;
    const formatted = new Intl.NumberFormat(userLocale).format(numberWithThousands);

    return formatted.charAt(1);
};

/**
 * Convert number string from one locale to another
 */
export const convertNumberLocale = (
    value: string,
    fromLocale: string,
    toLocale: string
): string => {
    // Remove thousands separators
    const fromThousands = getThousandsSeparator(fromLocale);
    const cleanValue = value.replace(new RegExp(`\\${fromThousands}`, 'g'), '');

    // Replace decimal separator
    const fromDecimal = getDecimalSeparator(fromLocale);
    const toDecimal = getDecimalSeparator(toLocale);
    const normalized = cleanValue.replace(fromDecimal, toDecimal);

    return normalized;
};

/**
 * Get supported locales
 */
export const getSupportedLocales = () => {
    return [
        { code: 'en', name: 'English', nativeName: 'English' },
        { code: 'es', name: 'Spanish', nativeName: 'Español' },
        { code: 'fr', name: 'French', nativeName: 'Français' },
        { code: 'de', name: 'German', nativeName: 'Deutsch' },
        { code: 'zh', name: 'Chinese', nativeName: '中文' },
        { code: 'ar', name: 'Arabic', nativeName: 'العربية' }
    ];
};

/**
 * Get currency by country code
 */
export const getCurrencyByCountry = (countryCode: string): string => {
    const currencyMap: Record<string, string> = {
        US: 'USD',
        GB: 'GBP',
        EU: 'EUR',
        DE: 'EUR',
        FR: 'EUR',
        ES: 'EUR',
        IT: 'EUR',
        JP: 'JPY',
        CN: 'CNY',
        IN: 'INR',
        AU: 'AUD',
        CA: 'CAD',
        MX: 'MXN',
        BR: 'BRL',
        AE: 'AED',
        SA: 'SAR'
    };

    return currencyMap[countryCode] || 'USD';
};
