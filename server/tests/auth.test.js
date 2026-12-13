import { describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import User from '../src/models/User.js'
import redis from '../src/config/redis.js'
import { addEmailJob } from '../src/queues/emailQueue.js'
import { createToken, VERIFY_TOKEN_PREFIX, RESET_TOKEN_PREFIX } from '../src/utils/verificationToken.js'
import { createUser } from './helpers/factories.js'

describe('Auth', () => {
  describe('POST /api/auth/register', () => {
    it('creates an unverified user with a hashed password and queues a verification email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Neo', email: '  Neo@Matrix.dev ', password: 'redpill123' })

      expect(res.status).toBe(201)
      const user = await User.findOne({ email: 'neo@matrix.dev' })
      expect(user).not.toBeNull()
      expect(user.isVerified).toBe(false)
      expect(user.password).not.toBe('redpill123')
      expect(addEmailJob).toHaveBeenCalledWith(expect.objectContaining({ to: 'neo@matrix.dev' }))
      expect(JSON.stringify(res.body)).not.toContain('redpill123')
    })

    it('rejects a duplicate email', async () => {
      await createUser({ email: 'taken@test.dev' })

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'X', email: 'taken@test.dev', password: 'password123' })

      expect(res.status).toBe(400)
    })
  })

  describe('POST /api/auth/login', () => {
    it('returns a token for valid credentials and never returns the password', async () => {
      await createUser({ email: 'ok@test.dev', password: 'password123' })

      const res = await request(app).post('/api/auth/login').send({ email: 'ok@test.dev', password: 'password123' })

      expect(res.status).toBe(200)
      expect(res.body.token).toEqual(expect.any(String))
      expect(res.body.user.password).toBeUndefined()
    })

    it('accepts the email with different case and surrounding spaces', async () => {
      await createUser({ email: 'mixed@test.dev', password: 'password123' })

      const res = await request(app).post('/api/auth/login').send({ email: '  Mixed@Test.DEV ', password: 'password123' })

      expect(res.status).toBe(200)
    })

    it('rejects a wrong password', async () => {
      await createUser({ email: 'ok@test.dev', password: 'password123' })

      const res = await request(app).post('/api/auth/login').send({ email: 'ok@test.dev', password: 'nope' })

      expect(res.status).toBe(401)
    })

    it('blocks login until the email is verified', async () => {
      await createUser({ email: 'new@test.dev', isVerified: false })

      const res = await request(app).post('/api/auth/login').send({ email: 'new@test.dev', password: 'password123' })

      expect(res.status).toBe(403)
      expect(res.body.code).toBe('EMAIL_NOT_VERIFIED')
    })
  })

  describe('email verification and password reset', () => {
    it('verifies the email with a valid token, and the token is single-use', async () => {
      const { user } = await createUser({ isVerified: false })
      const token = await createToken(VERIFY_TOKEN_PREFIX, user._id)

      const first = await request(app).post('/api/auth/verify-email').send({ token })
      const second = await request(app).post('/api/auth/verify-email').send({ token })

      expect(first.status).toBe(200)
      expect((await User.findById(user._id)).isVerified).toBe(true)
      expect(second.status).toBe(400)
    })

    it('resets the password with a valid token', async () => {
      const { user } = await createUser({ email: 'reset@test.dev' })
      const token = await createToken(RESET_TOKEN_PREFIX, user._id)

      const res = await request(app).post('/api/auth/reset-password').send({ token, newPassword: 'brandnew123' })
      const login = await request(app).post('/api/auth/login').send({ email: 'reset@test.dev', password: 'brandnew123' })

      expect(res.status).toBe(200)
      expect(login.status).toBe(200)
      expect(await redis.get(`${RESET_TOKEN_PREFIX}${token}`)).toBeNull()
    })
  })

  describe('protected routes', () => {
    it('rejects a request without a token', async () => {
      const res = await request(app).get('/api/auth/me')
      expect(res.status).toBe(401)
    })

    it('rejects a forged token', async () => {
      const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi')
      expect(res.status).toBe(401)
    })

    it('returns the current user with a valid token', async () => {
      const { user, auth } = await createUser()

      const res = await request(app).get('/api/auth/me').set(auth)

      expect(res.status).toBe(200)
      expect(res.body.user._id).toBe(user._id.toString())
    })
  })
})
