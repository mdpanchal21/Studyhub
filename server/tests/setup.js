import { vi, beforeAll, afterAll, afterEach } from 'vitest'
import mongoose from 'mongoose'
import crypto from 'crypto'

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-secret'
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.CLOUDINARY_CLOUD_NAME = 'demo'
process.env.CLOUDINARY_API_KEY = 'test-key'
process.env.CLOUDINARY_API_SECRET = 'test-secret'

// ── External services are replaced so tests run offline, fast and free ──

vi.mock('../src/config/redis.js', async () => {
  const { default: RedisMock } = await import('ioredis-mock')
  return { default: new RedisMock(), BULLMQ_CONNECTION: {} }
})

vi.mock('../src/queues/aiQueue.js', () => ({
  aiQueue: {},
  addAIJob: vi.fn().mockResolvedValue({ id: 'job' }),
  addFlashcardJob: vi.fn().mockResolvedValue({ id: 'job' }),
}))

vi.mock('../src/queues/emailQueue.js', () => ({
  emailQueue: {},
  addEmailJob: vi.fn().mockResolvedValue({ id: 'job' }),
}))

vi.mock('../src/config/ai.js', () => ({
  initAI: vi.fn(),
  getAIResponse: vi.fn().mockResolvedValue({ text: 'mock AI answer' }),
  getAIResponseStructured: vi.fn().mockResolvedValue([]),
  getAIResponseStream: vi.fn().mockResolvedValue({ text: 'mock AI answer' }),
}))

beforeAll(async () => {
  const dbName = `test_${crypto.randomBytes(6).toString('hex')}`
  await mongoose.connect(process.env.TEST_MONGO_URI, { dbName })
})

afterEach(async () => {
  const { default: redis } = await import('../src/config/redis.js')
  await redis.flushall()
  const collections = await mongoose.connection.db.collections()
  await Promise.all(collections.map((c) => c.deleteMany({})))
  vi.clearAllMocks()
})

afterAll(async () => {
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
})
