import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import Notification from '../src/models/Notification.js'
import Message from '../src/models/Message.js'
import { getAIResponse } from '../src/config/ai.js'
import { createUser, createRoom, createDoubt, createFile } from './helpers/factories.js'

/**
 * Regression tests for access-control bugs. Each test describes the attack;
 * they were written to fail first, then the code was fixed to make them pass.
 */
describe('Security: REST access control', () => {
  let alice, bob, outsider, room, otherRoom

  beforeEach(async () => {
    alice = await createUser()
    bob = await createUser()
    outsider = await createUser()
    room = await createRoom(alice.user, [bob.user])
    otherRoom = await createRoom(outsider.user)
  })

  describe('POST /api/ai/explain/:id', () => {
    it('rejects a user who is not a member of the doubt\'s room', async () => {
      const doubt = await createDoubt(room, bob.user)

      const res = await request(app).post(`/api/ai/explain/${doubt._id}`).set(outsider.auth)

      expect(res.status).toBe(403)
      expect(getAIResponse).not.toHaveBeenCalled()
    })

    it('lets a room member get an explanation', async () => {
      const doubt = await createDoubt(room, bob.user)

      const res = await request(app).post(`/api/ai/explain/${doubt._id}`).set(alice.auth)

      expect(res.status).toBe(200)
      expect(res.body.doubt.aiAnswer).toBe('mock AI answer')
    })
  })

  describe('POST /api/messages/:roomId with a file attachment', () => {
    it('rejects a fileRef that belongs to another room', async () => {
      const foreignFile = await createFile(otherRoom, outsider.user)

      const res = await request(app)
        .post(`/api/messages/${room._id}`)
        .set(bob.auth)
        .send({ content: 'look', type: 'file', fileRef: foreignFile._id })

      expect(res.status).toBe(400)
      expect(await Message.countDocuments()).toBe(0)
    })

    it('ignores a client-supplied fileUrl and uses the stored file\'s data', async () => {
      const file = await createFile(room, bob.user)

      const res = await request(app)
        .post(`/api/messages/${room._id}`)
        .set(bob.auth)
        .send({
          content: file.fileName,
          type: 'file',
          fileRef: file._id,
          fileUrl: 'https://evil.example.com/malware.exe',
          fileName: 'homework.pdf',
        })

      expect(res.status).toBe(201)
      expect(res.body.message.fileUrl).toBe(file.fileUrl)
      expect(res.body.message.fileName).toBe(file.fileName)
    })

    it('rejects a file message without a fileRef that carries an arbitrary URL', async () => {
      const res = await request(app)
        .post(`/api/messages/${room._id}`)
        .set(bob.auth)
        .send({ content: 'x', type: 'file', fileUrl: 'https://evil.example.com/x.exe' })

      expect(res.status).toBe(400)
    })
  })

  describe('PATCH /api/notifications/:id/read', () => {
    it('cannot mark another user\'s notification as read', async () => {
      const note = await Notification.create({ user: alice.user._id, type: 'join_request', message: 'hi' })

      const res = await request(app).patch(`/api/notifications/${note._id}/read`).set(outsider.auth)

      expect(res.status).toBe(404)
      expect((await Notification.findById(note._id)).isRead).toBe(false)
    })

    it('marks the owner\'s own notification as read', async () => {
      const note = await Notification.create({ user: alice.user._id, type: 'join_request', message: 'hi' })

      const res = await request(app).patch(`/api/notifications/${note._id}/read`).set(alice.auth)

      expect(res.status).toBe(200)
      expect((await Notification.findById(note._id)).isRead).toBe(true)
    })
  })

  describe('GET /api/files/download', () => {
    const okResponse = () =>
      new Response(Buffer.from('%PDF-1.4'), { status: 200, headers: { 'content-type': 'application/pdf' } })

    it('refuses to download a file from a room the user is not in', async () => {
      const file = await createFile(room, bob.user)
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(okResponse())

      const res = await request(app)
        .get('/api/files/download')
        .query({ url: file.fileUrl, fileName: file.fileName })
        .set(outsider.auth)

      expect(res.status).toBe(403)
      expect(fetchSpy).not.toHaveBeenCalled()
      fetchSpy.mockRestore()
    })

    it('refuses a URL that is not a StudyHub file', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(okResponse())

      const res = await request(app)
        .get('/api/files/download')
        .query({ url: 'https://res.cloudinary.com/demo/image/upload/v1/someone-else/secret.pdf' })
        .set(alice.auth)

      expect(res.status).toBe(404)
      expect(fetchSpy).not.toHaveBeenCalled()
      fetchSpy.mockRestore()
    })

    it('lets a room member download the room\'s file', async () => {
      const file = await createFile(room, bob.user)
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(okResponse())

      const res = await request(app)
        .get('/api/files/download')
        .query({ url: file.fileUrl, fileName: file.fileName })
        .set(alice.auth)

      expect(res.status).toBe(200)
      expect(res.headers['content-type']).toContain('application/pdf')
      fetchSpy.mockRestore()
    })
  })
})
