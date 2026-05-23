 import Redis from 'ioredis';

function getRedisUrl(): string {
  const url = process.env['REDIS_URL'];
  if (!url) throw new Error('REDIS_URL environment variable is not set');
  return url;
}

// Single Redis instance shared across the app
let redisInstance: Redis | null = null;

export function getRedis(): Redis {
  if (!redisInstance) {
    redisInstance = new Redis(getRedisUrl(), {
      maxRetriesPerRequest: 3,
      lazyConnect: true,
      tls: getRedisUrl().startsWith('rediss://') ? {} : undefined,
    });

    redisInstance.on('error', (err) => {
      console.error('[redis] connection error:', err.message);
    });

    redisInstance.on('connect', () => {
      console.log('[redis] connected');
    });
  }
  return redisInstance;
}
