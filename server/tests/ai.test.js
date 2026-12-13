import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import Flashcard from '../src/models/Flashcard.js'
import { addAIJob, addFlashcardJob } from '../src/queues/aiQueue.js'
import { getAIResponse, getAIResponseStructured, getAIResponseStream } from '../src/config/ai.js'
import { createUser, createRoom, createDoubt } from './helpers/factories.js'

describe('AI endpoints', () => {
  let alice, bob, outsider, room

  beforeEach(async () => {
    alice = await createUser()
    bob = await createUser()
    outsider = await createUser()
    room = await createRoom(alice.user, [bob.user])
  })

  describe('POST /api/ai/quiz', () => {
    it('does not use flashcards from a room the user is not in', async () => {
      await Flashcard.create({ user: alice.user._id, room: room._id, topic: 'secret', question: 'Private Q', answer: 'Private A' })

      const res = await request(app).post('/api/ai/quiz').set(outsider.auth).send({ topic: 'x', roomId: room._id })

      expect(res.status).toBe(403)
      expect(getAIResponseStructured).not.toHaveBeenCalled()
    })

    it('uses the room\'s flashcards for a member', async () => {
      await Flashcard.create({ user: alice.user._id, room: room._id, topic: 'graphs', question: 'What is BFS?', answer: 'Level order' })

      const res = await request(app).post('/api/ai/quiz').set(bob.auth).send({ topic: 'graphs', roomId: room._id })

      expect(res.status).toBe(200)
      expect(getAIResponseStructured.mock.calls[0][0]).toContain('What is BFS?')
    })

    it('rejects an out-of-range question count', async () => {
      const res = await request(app).post('/api/ai/quiz').set(bob.auth).send({ topic: 'graphs', count: 500 })
      expect(res.status).toBe(400)
    })
  })

  describe('POST /api/ai/ask', () => {
    it('rejects an empty or oversized question', async () => {
      const empty = await request(app).post('/api/ai/ask').set(bob.auth).send({ question: '   ' })
      const huge = await request(app).post('/api/ai/ask').set(bob.auth).send({ question: 'x'.repeat(5000) })

      expect(empty.status).toBe(400)
      expect(huge.status).toBe(400)
      expect(getAIResponse).not.toHaveBeenCalled()
    })
  })

  describe('input validation on AI jobs', () => {
    it('accepts a doubt with only a title (the description is optional in the form)', async () => {
      const res = await request(app).post(`/api/doubts/${room._id}`).set(bob.auth).send({ title: 'What is a trie?', description: '' })

      expect(res.status).toBe(201)
      expect(addAIJob).toHaveBeenCalledTimes(1)
    })

    it('rejects a doubt without a title or with an oversized description', async () => {
      const noTitle = await request(app).post(`/api/doubts/${room._id}`).set(bob.auth).send({ description: 'help' })
      const huge = await request(app)
        .post(`/api/doubts/${room._id}`)
        .set(bob.auth)
        .send({ title: 'ok', description: 'x'.repeat(20_000) })

      expect(noTitle.status).toBe(400)
      expect(huge.status).toBe(400)
      expect(addAIJob).not.toHaveBeenCalled()
    })

    it('rejects a flashcard topic that is missing or too long', async () => {
      const missing = await request(app).post(`/api/flashcards/${room._id}/generate`).set(bob.auth).send({})
      const huge = await request(app).post(`/api/flashcards/${room._id}/generate`).set(bob.auth).send({ topic: 'x'.repeat(500) })

      expect(missing.status).toBe(400)
      expect(huge.status).toBe(400)
      expect(addFlashcardJob).not.toHaveBeenCalled()
    })

    it('rejects a roadmap with an unreasonable duration', async () => {
      const res = await request(app)
        .post('/api/roadmaps/generate')
        .set(bob.auth)
        .send({ targetRole: 'SDE', currentLevel: 'beginner', hoursPerDay: 2, durationWeeks: 1000 })

      expect(res.status).toBe(400)
      expect(getAIResponseStream).not.toHaveBeenCalled()
    })
  })

  describe('daily AI quota per user', () => {
    beforeEach(() => {
      process.env.AI_DAILY_LIMIT = '3'
    })
    afterEach(() => {
      delete process.env.AI_DAILY_LIMIT
    })

    const askDoubt = (user) =>
      request(app).post(`/api/doubts/${room._id}`).set(user.auth).send({ title: 'Q', description: 'D' })

    it('blocks AI requests after the daily limit is reached', async () => {
      for (let i = 0; i < 3; i++) {
        expect((await askDoubt(bob)).status).toBe(201)
      }

      const blocked = await askDoubt(bob)

      expect(blocked.status).toBe(429)
      expect(addAIJob).toHaveBeenCalledTimes(3)
    })

    it('counts every AI feature against the same quota', async () => {
      await askDoubt(bob)
      await request(app).post(`/api/flashcards/${room._id}/generate`).set(bob.auth).send({ topic: 'trees' })
      const doubt = await createDoubt(room, bob.user, { status: 'failed' })
      await request(app).post(`/api/doubts/${doubt._id}/retry`).set(bob.auth)

      const blocked = await request(app).post(`/api/flashcards/${room._id}/generate`).set(bob.auth).send({ topic: 'heaps' })

      expect(blocked.status).toBe(429)
    })

    it('tracks each user separately', async () => {
      for (let i = 0; i < 3; i++) await askDoubt(bob)

      expect((await askDoubt(bob)).status).toBe(429)
      expect((await askDoubt(alice)).status).toBe(201)
    })
  })
})
