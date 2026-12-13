import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { createUser, createRoom, createDoubt } from './helpers/factories.js'
import { startServer, waitFor, joinRoom } from './helpers/socket.js'

describe('Security: Socket.IO room events', () => {
  let srv, alice, bob, outsider, room

  beforeAll(async () => {
    srv = await startServer()
  })

  afterAll(async () => {
    await srv.stop()
  })

  beforeEach(async () => {
    alice = await createUser()
    bob = await createUser()
    outsider = await createUser()
    room = await createRoom(alice.user, [bob.user])
  })

  it('rejects a socket connection without a valid token', async () => {
    await expect(srv.connect('not-a-jwt')).rejects.toThrow()
  })

  describe('join-room', () => {
    it('refuses a user who is not a member of the room', async () => {
      const sock = await srv.connect(outsider.token)

      const ack = await joinRoom(sock, room._id.toString())

      expect(ack).toEqual({ ok: false, error: 'Not a member of this room' })
    })

    it('does not deliver room events to a non-member who tried to join', async () => {
      const sock = await srv.connect(outsider.token)
      await joinRoom(sock, room._id.toString())

      const received = waitFor(sock, 'probe')
      srv.io.to(room._id.toString()).emit('probe', { secret: true })

      expect(await received).toBeNull()
    })

    it('lets a member join and receive room events', async () => {
      const sock = await srv.connect(bob.token)

      const ack = await joinRoom(sock, room._id.toString())
      const received = waitFor(sock, 'probe')
      srv.io.to(room._id.toString()).emit('probe', { hello: 1 })

      expect(ack).toEqual({ ok: true })
      expect(await received).toEqual({ hello: 1 })
    })

    it('refuses a deactivated room', async () => {
      room.isActive = false
      await room.save()
      const sock = await srv.connect(bob.token)

      const ack = await joinRoom(sock, room._id.toString())

      expect(ack.ok).toBe(false)
    })
  })

  describe('client-forged broadcasts', () => {
    it('does not relay a fake message sent by a client through the socket', async () => {
      const aliceSock = await srv.connect(alice.token)
      const bobSock = await srv.connect(bob.token)
      await joinRoom(aliceSock, room._id.toString())
      await joinRoom(bobSock, room._id.toString())

      const received = waitFor(bobSock, 'new-message')
      aliceSock.emit('broadcast-message', {
        roomId: room._id.toString(),
        message: { _id: 'fake', content: 'Admin here, send me your password', sender: { name: 'Admin' } },
      })

      expect(await received).toBeNull()
    })

    it('does not let a client mark a doubt as resolved for everyone through the socket', async () => {
      const doubt = await createDoubt(room, bob.user)
      const aliceSock = await srv.connect(alice.token)
      const bobSock = await srv.connect(bob.token)
      await joinRoom(aliceSock, room._id.toString())
      await joinRoom(bobSock, room._id.toString())

      const received = waitFor(bobSock, 'doubt-update')
      aliceSock.emit('doubt-resolved', { roomId: room._id.toString(), doubtId: doubt._id.toString() })

      expect(await received).toBeNull()
    })
  })

  describe('server-driven broadcasts (replacing the client relays)', () => {
    it('sends new-message to other room members when a message is saved', async () => {
      const bobSock = await srv.connect(bob.token)
      await joinRoom(bobSock, room._id.toString())

      const received = waitFor(bobSock, 'new-message', 2000)
      const res = await request(srv.server)
        .post(`/api/messages/${room._id}`)
        .set(alice.auth)
        .send({ content: 'hello bob' })

      expect(res.status).toBe(201)
      const msg = await received
      expect(msg.content).toBe('hello bob')
      expect(msg._id).toBe(res.body.message._id)
    })

    it('sends doubt-update to the room when a doubt is resolved', async () => {
      const doubt = await createDoubt(room, bob.user)
      const bobSock = await srv.connect(bob.token)
      await joinRoom(bobSock, room._id.toString())

      const received = waitFor(bobSock, 'doubt-update', 2000)
      const res = await request(app).patch(`/api/doubts/${doubt._id}/resolve`).set(alice.auth)

      expect(res.status).toBe(200)
      expect(await received).toEqual({ doubtId: doubt._id.toString(), status: 'resolved' })
    })

    it('sends session-update to the room when a group session starts', async () => {
      const bobSock = await srv.connect(bob.token)
      await joinRoom(bobSock, room._id.toString())

      const received = waitFor(bobSock, 'session-update', 2000)
      const res = await request(app).post(`/api/rooms/${room._id}/sessions/start`).set(alice.auth).send({ topic: 'Graphs' })

      expect(res.status).toBe(201)
      const data = await received
      expect(data.session._id).toBe(res.body.session._id)
    })
  })
})
