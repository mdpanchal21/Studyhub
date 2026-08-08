import Redis from 'ioredis'

const isCloudRedis = Boolean(
  process.env.REDIS_HOST &&
  !process.env.REDIS_HOST.includes('localhost') &&
  !process.env.REDIS_HOST.includes('127.0.0.1')
)

const redisOptions = {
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

const redis = new Redis(redisOptions)

redis.on('connect', () => console.log('Redis connected'))
redis.on('error', (err) => {
  if (err.code === 'ECONNRESET' || err.message?.includes('ECONNRESET')) {
    // Upstash closes idle socket connections periodically; ioredis auto-reconnects automatically
    return
  }
  console.error('Redis error:', err.message || err)
})

export const BULLMQ_CONNECTION = {
  host: redisOptions.host,
  port: redisOptions.port,
  password: redisOptions.password,
  tls: redisOptions.tls,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  keepAlive: 10000,
}

export default redis
