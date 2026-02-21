import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Import translations
import enTranslations from './locales/en/common.json';
import esTranslations from './locales/es/common.json';
import frTranslations from './locales/fr/common.json';
import deTranslations from './locales/de/common.json';
import zhTranslations from './locales/zh/common.json';
import arTranslations from './locales/ar/common.json';

const resources = {
    en: {
        common: enTranslations
    },
    es: {
        common: esTranslations
    },
    fr: {
        common: frTranslations
    },
    de: {
        common: deTranslations
    },
    zh: {
        common: zhTranslations
    },
    ar: {
        common: arTranslations
    }
};

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources,
        fallbackLng: 'en',
        defaultNS: 'common',

        interpolation: {
            escapeValue: false,
            format: (value, format, lng) => {
                // Currency formatting
                if (format === 'currency') {
                    return new Intl.NumberFormat(lng, {
                        style: 'currency',
                        currency: value.currency || 'USD'
                    }).format(value.amount);
                }

                // Date formatting
                if (format === 'date') {
                    return new Intl.DateTimeFormat(lng, {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    }).format(new Date(value));
                }

                // Date + Time formatting
                if (format === 'datetime') {
                    return new Intl.DateTimeFormat(lng, {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    }).format(new Date(value));
                }

                // Number formatting
                if (format === 'number') {
                    return new Intl.NumberFormat(lng).format(value);
                }

                return value;
            }
        },

        detection: {
            order: ['localStorage', 'navigator', 'htmlTag'],
            caches: ['localStorage']
        }
    });

export default i18n;
