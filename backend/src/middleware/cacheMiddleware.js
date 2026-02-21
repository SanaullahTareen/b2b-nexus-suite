const redisCacheService = require('../services/redisCacheService');

/**
 * Cache middleware factory
 * @param {number} ttl - Time to live in seconds
 * @param {function} keyGenerator - Function to generate cache key from request
 */
const cacheMiddleware = (ttl = 3600, keyGenerator = null) => {
    return async (req, res, next) => {
        // Skip caching for non-GET requests
        if (req.method !== 'GET') {
            return next();
        }

        // Generate cache key
        const cacheKey = keyGenerator
            ? keyGenerator(req)
            : `cache:${req.originalUrl || req.url}`;

        try {
            // Try to get from cache
            const cachedData = await redisCacheService.get(cacheKey);

            if (cachedData) {
                console.log(`✅ Cache HIT: ${cacheKey}`);
                return res.json(cachedData);
            }

            console.log(`❌ Cache MISS: ${cacheKey}`);

            // Store original res.json function
            const originalJson = res.json.bind(res);

            // Override res.json to cache the response
            res.json = function (data) {
                // Cache the response
                redisCacheService.set(cacheKey, data, ttl)
                    .then(() => console.log(`💾 Cached: ${cacheKey}`))
                    .catch(err => console.error('Cache save error:', err));

                // Call original json function
                return originalJson(data);
            };

            next();
        } catch (error) {
            console.error('Cache middleware error:', error);
            next();
        }
    };
};

/**
 * Invalidate cache by pattern
 */
const invalidateCache = async (pattern) => {
    try {
        const count = await redisCacheService.delPattern(pattern);
        console.log(`🗑️ Invalidated ${count} cache entries matching: ${pattern}`);
        return count;
    } catch (error) {
        console.error('Cache invalidation error:', error);
        return 0;
    }
};

/**
 * Cache invalidation middleware for write operations
 */
const invalidateCacheMiddleware = (patterns) => {
    return async (req, res, next) => {
        // Store original functions
        const originalJson = res.json.bind(res);
        const originalSend = res.send.bind(res);

        // Override response functions
        const invalidateAndRespond = (originalFn) => {
            return async function (data) {
                // Invalidate cache after successful response
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    const invalidationPatterns = typeof patterns === 'function'
                        ? patterns(req)
                        : patterns;

                    for (const pattern of invalidationPatterns) {
                        await invalidateCache(pattern);
                    }
                }

                return originalFn(data);
            };
        };

        res.json = invalidateAndRespond(originalJson);
        res.send = invalidateAndRespond(originalSend);

        next();
    };
};

/**
 * Product cache key generator
 */
const productCacheKey = (req) => {
    const { category, search, page = 1, limit = 20 } = req.query;
    return `cache:products:${category || 'all'}:${search || 'none'}:${page}:${limit}`;
};

/**
 * Order cache key generator
 */
const orderCacheKey = (req) => {
    const userId = req.user?._id || 'guest';
    const { page = 1, limit = 20 } = req.query;
    return `cache:orders:user:${userId}:${page}:${limit}`;
};

/**
 * Analytics cache key generator
 */
const analyticsCacheKey = (req) => {
    const { startDate, endDate, vendorId } = req.query;
    return `cache:analytics:${vendorId || 'all'}:${startDate || 'none'}:${endDate || 'none'}`;
};

module.exports = {
    cacheMiddleware,
    invalidateCache,
    invalidateCacheMiddleware,
    productCacheKey,
    orderCacheKey,
    analyticsCacheKey
};
