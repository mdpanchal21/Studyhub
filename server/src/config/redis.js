import Redis from 'ioredis'

let redisOptions

if (process.env.REDIS_URL) {
  const isTls = process.env.REDIS_URL.startsWith('rediss://')
  redisOptions = {
    url: process.env.REDIS_URL,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    keepAlive: 10000,
    ...(isTls ? { tls: { rejectUnauthorized: false } } : {}),
  }
} else {
  const isCloudRedis = Boolean(
    process.env.REDIS_HOST &&
    !process.env.REDIS_HOST.includes('localhost') &&
    !process.env.REDIS_HOST.includes('127.0.0.1')
  )
  redisOptions = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    keepAlive: 10000,
    ...(isCloudRedis || process.env.REDIS_TLS === 'true'
      ? { tls: { rejectUnauthorized: false } }
      : {}),
  }
}

const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, redisOptions)
  : new Redis(redisOptions)

redis.on('connect', () => console.log('Redis connected'))
redis.on('error', (err) => {
  if (err.code === 'ECONNRESET' || err.message?.includes('ECONNRESET')) return
  console.error('Redis error:', err.message || err)
})

export const BULLMQ_CONNECTION = process.env.REDIS_URL
  ? {
      url: process.env.REDIS_URL,
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      keepAlive: 10000,
      ...(process.env.REDIS_URL.startsWith('rediss://') ? { tls: { rejectUnauthorized: false } } : {}),
    }
  : {
      host: redisOptions.host,
      port: redisOptions.port,
      password: redisOptions.password,
      tls: redisOptions.tls,
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      keepAlive: 10000,
    }

export default redis
