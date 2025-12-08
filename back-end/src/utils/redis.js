
const Redis = require('ioredis');
const { config } = require('../config/config');

let redisClient = null;

/**
 * Initialize Redis client (optional)
 * Only use if REDIS_URL is configured
 */
const initRedis = () => {
  if (!config.redisUrl) {
    console.log('ℹ️ Redis not configured, using memory store for rate limiting');
    return null;
  }

  try {
    redisClient = new Redis(config.redisUrl, {
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
    });

    redisClient.on('connect', () => {
      console.log('✅ Redis connected');
    });

    redisClient.on('error', (err) => {
      console.error('❌ Redis error:', err);
    });

    return redisClient;
  } catch (error) {
    console.error('❌ Failed to initialize Redis:', error);
    return null;
  }
};

const getRedisClient = () => redisClient;

module.exports = {
  initRedis,
  getRedisClient,
};