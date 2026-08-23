import crypto from 'crypto'
import redis from '../config/redis.js'

const DEFAULT_TTL_SECONDS = 60 * 60 * 24

export const VERIFY_TOKEN_PREFIX = 'verify:'
export const RESET_TOKEN_PREFIX = 'reset:'
export const RESET_TOKEN_TTL_SECONDS = 60 * 30

export const createToken = async (prefix, userId, ttlSeconds = DEFAULT_TTL_SECONDS) => {
  const token = crypto.randomBytes(32).toString('hex')
  await redis.set(`${prefix}${token}`, String(userId), 'EX', ttlSeconds)
  return token
}

export const consumeToken = async (prefix, token) => {
  if (!token || typeof token !== 'string') return null
  const key = `${prefix}${token}`
  const userId = await redis.get(key)
  if (!userId) return null
  await redis.del(key)
  return userId
}
