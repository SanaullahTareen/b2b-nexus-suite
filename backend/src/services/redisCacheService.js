const redis = require('redis');

class RedisCacheService {
    constructor() {
        this.client = null;
        this.isConnected = false;
        this.initialize();
    }

    async initialize() {
        try {
            // Only initialize if Redis URL is provided
            if (!process.env.REDIS_URL) {
                console.warn('⚠️ REDIS_URL not configured. Using in-memory cache fallback.');
                return;
            }

            this.client = redis.createClient({
                url: process.env.REDIS_URL,
                socket: {
                    reconnectStrategy: (retries) => {
                        if (retries > 10) {
                            console.error('❌ Redis: Too many reconnection attempts');
                            return new Error('Too many retries');
                        }
                        return retries * 100; // Exponential backoff
                    }
                }
            });

            this.client.on('error', (err) => {
                console.error('Redis Client Error:', err);
                this.isConnected = false;
            });

            this.client.on('connect', () => {
                console.log('✅ Redis connected');
                this.isConnected = true;
            });

            this.client.on('ready', () => {
                console.log('✅ Redis ready');
            });

            this.client.on('reconnecting', () => {
                console.log('🔄 Redis reconnecting...');
            });

            await this.client.connect();
        } catch (error) {
            console.error('❌ Redis initialization failed:', error.message);
            this.client = null;
            this.isConnected = false;
        }
    }

    /**
     * Get value from cache
     */
    async get(key) {
        if (!this.client || !this.isConnected) {
            return null;
        }

        try {
            const value = await this.client.get(key);
            if (value) {
                return JSON.parse(value);
            }
            return null;
        } catch (error) {
            console.error(`Redis GET error for key "${key}":`, error.message);
            return null;
        }
    }

    /**
     * Set value in cache with TTL
     */
    async set(key, value, ttl = 3600) {
        if (!this.client || !this.isConnected) {
            return false;
        }

        try {
            const serialized = JSON.stringify(value);
            await this.client.setEx(key, ttl, serialized);
            return true;
        } catch (error) {
            console.error(`Redis SET error for key "${key}":`, error.message);
            return false;
        }
    }

    /**
     * Delete key from cache
     */
    async del(key) {
        if (!this.client || !this.isConnected) {
            return false;
        }

        try {
            await this.client.del(key);
            return true;
        } catch (error) {
            console.error(`Redis DEL error for key "${key}":`, error.message);
            return false;
        }
    }

    /**
     * Delete keys matching pattern
     */
    async delPattern(pattern) {
        if (!this.client || !this.isConnected) {
            return 0;
        }

        try {
            const keys = await this.client.keys(pattern);
            if (keys.length > 0) {
                await this.client.del(keys);
                return keys.length;
            }
            return 0;
        } catch (error) {
            console.error(`Redis DEL PATTERN error for "${pattern}":`, error.message);
            return 0;
        }
    }

    /**
     * Check if key exists
     */
    async exists(key) {
        if (!this.client || !this.isConnected) {
            return false;
        }

        try {
            const result = await this.client.exists(key);
            return result === 1;
        } catch (error) {
            console.error(`Redis EXISTS error for key "${key}":`, error.message);
            return false;
        }
    }

    /**
     * Increment value
     */
    async incr(key) {
        if (!this.client || !this.isConnected) {
            return 0;
        }

        try {
            return await this.client.incr(key);
        } catch (error) {
            console.error(`Redis INCR error for key "${key}":`, error.message);
            return 0;
        }
    }

    /**
     * Set expiration time
     */
    async expire(key, seconds) {
        if (!this.client || !this.isConnected) {
            return false;
        }

        try {
            await this.client.expire(key, seconds);
            return true;
        } catch (error) {
            console.error(`Redis EXPIRE error for key "${key}":`, error.message);
            return false;
        }
    }

    /**
     * Get multiple keys
     */
    async mGet(keys) {
        if (!this.client || !this.isConnected || keys.length === 0) {
            return [];
        }

        try {
            const values = await this.client.mGet(keys);
            return values.map(v => v ? JSON.parse(v) : null);
        } catch (error) {
            console.error('Redis MGET error:', error.message);
            return [];
        }
    }

    /**
     * Set multiple keys
     */
    async mSet(keyValuePairs) {
        if (!this.client || !this.isConnected || keyValuePairs.length === 0) {
            return false;
        }

        try {
            const serialized = keyValuePairs.map(([key, value]) => [
                key,
                JSON.stringify(value)
            ]).flat();

            await this.client.mSet(serialized);
            return true;
        } catch (error) {
            console.error('Redis MSET error:', error.message);
            return false;
        }
    }

    /**
     * Add to set
     */
    async sAdd(key, ...members) {
        if (!this.client || !this.isConnected) {
            return 0;
        }

        try {
            return await this.client.sAdd(key, members);
        } catch (error) {
            console.error(`Redis SADD error for key "${key}":`, error.message);
            return 0;
        }
    }

    /**
     * Get set members
     */
    async sMembers(key) {
        if (!this.client || !this.isConnected) {
            return [];
        }

        try {
            return await this.client.sMembers(key);
        } catch (error) {
            console.error(`Redis SMEMBERS error for key "${key}":`, error.message);
            return [];
        }
    }

    /**
     * Push to list
     */
    async lPush(key, ...values) {
        if (!this.client || !this.isConnected) {
            return 0;
        }

        try {
            const serialized = values.map(v => JSON.stringify(v));
            return await this.client.lPush(key, serialized);
        } catch (error) {
            console.error(`Redis LPUSH error for key "${key}":`, error.message);
            return 0;
        }
    }

    /**
     * Get list range
     */
    async lRange(key, start, stop) {
        if (!this.client || !this.isConnected) {
            return [];
        }

        try {
            const values = await this.client.lRange(key, start, stop);
            return values.map(v => JSON.parse(v));
        } catch (error) {
            console.error(`Redis LRANGE error for key "${key}":`, error.message);
            return [];
        }
    }

    /**
     * Set hash field
     */
    async hSet(key, field, value) {
        if (!this.client || !this.isConnected) {
            return false;
        }

        try {
            await this.client.hSet(key, field, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error(`Redis HSET error for key "${key}":`, error.message);
            return false;
        }
    }

    /**
     * Get hash field
     */
    async hGet(key, field) {
        if (!this.client || !this.isConnected) {
            return null;
        }

        try {
            const value = await this.client.hGet(key, field);
            return value ? JSON.parse(value) : null;
        } catch (error) {
            console.error(`Redis HGET error for key "${key}":`, error.message);
            return null;
        }
    }

    /**
     * Get all hash fields
     */
    async hGetAll(key) {
        if (!this.client || !this.isConnected) {
            return {};
        }

        try {
            const hash = await this.client.hGetAll(key);
            const result = {};
            for (const [field, value] of Object.entries(hash)) {
                result[field] = JSON.parse(value);
            }
            return result;
        } catch (error) {
            console.error(`Redis HGETALL error for key "${key}":`, error.message);
            return {};
        }
    }

    /**
     * Flush all data (use with caution!)
     */
    async flushAll() {
        if (!this.client || !this.isConnected) {
            return false;
        }

        try {
            await this.client.flushAll();
            console.log('⚠️ Redis: All data flushed');
            return true;
        } catch (error) {
            console.error('Redis FLUSHALL error:', error.message);
            return false;
        }
    }

    /**
     * Close connection
     */
    async disconnect() {
        if (this.client && this.isConnected) {
            try {
                await this.client.quit();
                console.log('Redis disconnected');
            } catch (error) {
                console.error('Redis disconnect error:', error.message);
            }
        }
    }

    /**
     * Get cache statistics
     */
    async getStats() {
        if (!this.client || !this.isConnected) {
            return { connected: false };
        }

        try {
            const info = await this.client.info('stats');
            const dbSize = await this.client.dbSize();

            return {
                connected: true,
                dbSize,
                info: info
            };
        } catch (error) {
            console.error('Redis stats error:', error.message);
            return { connected: this.isConnected, error: error.message };
        }
    }
}

// Create singleton instance
const redisCacheService = new RedisCacheService();

// Graceful shutdown
process.on('SIGINT', async () => {
    await redisCacheService.disconnect();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    await redisCacheService.disconnect();
    process.exit(0);
});

module.exports = redisCacheService;
