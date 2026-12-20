import redis from '../config/redis.js'

const DEFAULT_DAILY_LIMIT = 50
const DAY_SECONDS = 60 * 60 * 24

const secondsUntilUtcMidnight = () => {
  const now = new Date()
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  return Math.ceil((midnight - now.getTime()) / 1000)
}

/**
 * Per-user daily cap on AI requests, shared by every AI feature (doubts,
 * retries, flashcards, quizzes, roadmaps, ask/explain). The counter lives in
 * Redis, so the limit holds across all server instances, unlike the in-memory,
 * per-IP express-rate-limit store.
 *
 * Place it after `protect` and after input validation, so rejected requests
 * don't use up quota.
 */
export const aiQuota = async (req, res, next) => {
  const limit = parseInt(process.env.AI_DAILY_LIMIT, 10) || DEFAULT_DAILY_LIMIT
  const day = new Date().toISOString().slice(0, 10)
  const key = `ai-quota:${req.user._id}:${day}`

  try {
    const used = await redis.incr(key)
    if (used === 1) await redis.expire(key, DAY_SECONDS)

    if (used > limit) {
      res.set('Retry-After', String(secondsUntilUtcMidnight()))
      return res.status(429).json({
        code: 'AI_QUOTA_EXCEEDED',
        message: `You've reached today's limit of ${limit} AI requests. It resets at midnight UTC.`,
      })
    }
    res.set('X-AI-Quota-Remaining', String(limit - used))
  } catch (err) {
    // Fail open: a Redis outage shouldn't take down every AI feature.
    console.error('[aiQuota] Redis error, allowing request:', err.message)
  }
  next()
}
