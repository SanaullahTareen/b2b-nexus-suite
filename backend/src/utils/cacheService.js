// Caching utility for Redis or in-memory cache
class CacheService {
    constructor() {
        this.cache = new Map();
        this.ttl = 3600000; // 1 hour default TTL
    }

    set(key, value, ttl = this.ttl) {
        const expiry = Date.now() + ttl;
        this.cache.set(key, { value, expiry });
    }

    get(key) {
        const cached = this.cache.get(key);
        if (!cached) return null;

        if (Date.now() > cached.expiry) {
            this.cache.delete(key);
            return null;
        }

        return cached.value;
    }

    delete(key) {
        this.cache.delete(key);
    }

    clear() {
        this.cache.clear();
    }

    // Cache middleware
    cacheMiddleware(duration = 300000) {
        return (req, res, next) => {
            if (req.method !== 'GET') {
                return next();
            }

            const key = `cache_${req.originalUrl}`;
            const cached = this.get(key);

            if (cached) {
                return res.json(cached);
            }

            // Store original res.json
            const originalJson = res.json.bind(res);

            // Override res.json
            res.json = (body) => {
                this.set(key, body, duration);
                return originalJson(body);
            };

            next();
        };
    }

    // Invalidate cache by pattern
    invalidatePattern(pattern) {
        const keys = Array.from(this.cache.keys());
        keys.forEach(key => {
            if (key.includes(pattern)) {
                this.cache.delete(key);
            }
        });
    }
}

module.exports = new CacheService();
