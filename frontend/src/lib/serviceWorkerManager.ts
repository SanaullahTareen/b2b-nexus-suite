/**
 * Service Worker Registration and Management Utility
 */

class ServiceWorkerManager {
    constructor() {
        this.registration = null;
        this.isSupported = 'serviceWorker' in navigator;
    }

    /**
     * Register service worker
       */
    async register() {
        if (!this.isSupported) {
            console.warn('Service Workers are not supported in this browser');
            return null;
        }

        try {
            const registration = await navigator.serviceWorker.register('/sw.js', {
                scope: '/'
            });

            this.registration = registration;

            console.log('Service Worker registered successfully:', registration.scope);

            // Check for updates
            registration.addEventListener('updatefound', () => {
                const newWorker = registration.installing;
                console.log('New Service Worker found');

                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        // New service worker available, prompt user to reload
                        this.showUpdateNotification();
                    }
                });
            });

            // Handle controller change
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                console.log('Service Worker controller changed');
                window.location.reload();
            });

            return registration;
        } catch (error) {
            console.error('Service Worker registration failed:', error);
            return null;
        }
    }

    /**
     * Unregister service worker
     */
    async unregister() {
        if (!this.isSupported || !this.registration) {
            return false;
        }

        try {
            const success = await this.registration.unregister();
            console.log('Service Worker unregistered:', success);
            return success;
        } catch (error) {
            console.error('Service Worker unregistration failed:', error);
            return false;
        }
    }

    /**
     * Update service worker
     */
    async update() {
        if (!this.registration) {
            return null;
        }

        try {
            const registration = await this.registration.update();
            console.log('Service Worker updated');
            return registration;
        } catch (error) {
            console.error('Service Worker update failed:', error);
            return null;
        }
    }

    /**
     * Show update notification to user
     */
    showUpdateNotification() {
        // You can customize this to show a toast/banner in your app
        const shouldUpdate = confirm(
            'A new version of the app is available. Would you like to update now?'
        );

        if (shouldUpdate) {
            this.skipWaiting();
        }
    }

    /**
     * Skip waiting and activate new service worker
     */
    skipWaiting() {
        if (this.registration && this.registration.waiting) {
            this.registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
    }

    /**
     * Request permission for push notifications
     */
    async requestNotificationPermission() {
        if (!('Notification' in window)) {
            console.warn('Notifications are not supported');
            return false;
        }

        if (Notification.permission === 'granted') {
            return true;
        }

        if (Notification.permission !== 'denied') {
            const permission = await Notification.requestPermission();
            return permission === 'granted';
        }

        return false;
    }

    /**
     * Subscribe to push notifications
     */
    async subscribeToPush() {
        if (!this.registration) {
            console.error('Service Worker not registered');
            return null;
        }

        try {
            const hasPermission = await this.requestNotificationPermission();
            if (!hasPermission) {
                console.warn('Notification permission denied');
                return null;
            }

            // Generate VAPID keys on your server
            const publicVapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';

            if (!publicVapidKey) {
                console.warn('VAPID public key not configured');
                return null;
            }

            const subscription = await this.registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: this.urlBase64ToUint8Array(publicVapidKey)
            });

            console.log('Push subscription:', subscription);

            // Send subscription to server
            await this.sendSubscriptionToServer(subscription);

            return subscription;
        } catch (error) {
            console.error('Failed to subscribe to push notifications:', error);
            return null;
        }
    }

    /**
     * Unsubscribe from push notifications
     */
    async unsubscribeFromPush() {
        if (!this.registration) {
            return false;
        }

        try {
            const subscription = await this.registration.pushManager.getSubscription();
            if (subscription) {
                await subscription.unsubscribe();
                console.log('Unsubscribed from push notifications');
                return true;
            }
            return false;
        } catch (error) {
            console.error('Failed to unsubscribe from push:', error);
            return false;
        }
    }

    /**
     * Send subscription to server
     */
    async sendSubscriptionToServer(subscription) {
        try {
            const response = await fetch('/api/push/subscribe', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(subscription)
            });

            if (!response.ok) {
                throw new Error('Failed to send subscription to server');
            }

            console.log('Subscription sent to server');
        } catch (error) {
            console.error('Error sending subscription to server:', error);
        }
    }

    /**
     * Register background sync
     */
    async registerSync(tag) {
        if (!this.registration || !('sync' in this.registration)) {
            console.warn('Background Sync is not supported');
            return false;
        }

        try {
            await this.registration.sync.register(tag);
            console.log(`Background sync registered: ${tag}`);
            return true;
        } catch (error) {
            console.error('Failed to register sync:', error);
            return false;
        }
    }

    /**
     * Cache specific URLs
     */
    async cacheUrls(urls) {
        if (!this.registration || !this.registration.active) {
            console.warn('Service Worker not active');
            return false;
        }

        try {
            this.registration.active.postMessage({
                type: 'CACHE_URLS',
                urls
            });
            return true;
        } catch (error) {
            console.error('Failed to cache URLs:', error);
            return false;
        }
    }

    /**
     * Helper to convert VAPID key
     */
    urlBase64ToUint8Array(base64String) {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding)
            .replace(/\-/g, '+')
            .replace(/_/g, '/');

        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);

        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    }
}

// Create singleton instance
const swManager = new ServiceWorkerManager();

// Auto-register on load
if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
        swManager.register();
    });
}

export default swManager;
