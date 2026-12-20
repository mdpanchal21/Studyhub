import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import Room from '../src/models/Room.js'
import Message from '../src/models/Message.js'
import { createUser, createRoom } from './helpers/factories.js'

describe('Rooms & role-based access', () => {
  let alice, bob, outsider, room

  beforeEach(async () => {
    alice = await createUser()
    bob = await createUser()
    outsider = await createUser()
    room = await createRoom(alice.user, [bob.user])
  })

  it('creates a room with the creator as admin', async () => {
    const res = await request(app).post('/api/rooms').set(outsider.auth).send({ name: 'Algorithms', topic: 'DP' })

    expect(res.status).toBe(201)
    const created = await Room.findOne({ name: 'Algorithms' })
    expect(created.members).toHaveLength(1)
    expect(created.members[0].user.toString()).toBe(outsider.user._id.toString())
    expect(created.members[0].role).toBe('admin')
    expect(created.inviteCode).toEqual(expect.any(String))
  })

  it('lets a member read the room', async () => {
    const res = await request(app).get(`/api/rooms/${room._id}`).set(bob.auth)
    expect(res.status).toBe(200)
  })

  it('blocks a non-member from reading the room, its messages and its doubts', async () => {
    const [roomRes, msgRes, doubtRes] = await Promise.all([
      request(app).get(`/api/rooms/${room._id}`).set(outsider.auth),
      request(app).get(`/api/messages/${room._id}`).set(outsider.auth),
      request(app).get(`/api/doubts/${room._id}`).set(outsider.auth),
    ])

    expect(roomRes.status).toBe(403)
    expect(msgRes.status).toBe(403)
    expect(doubtRes.status).toBe(403)
  })

  it('returns 404 for a deactivated room', async () => {
    room.isActive = false
    await room.save()

    const res = await request(app).get(`/api/rooms/${room._id}`).set(alice.auth)

    expect(res.status).toBe(404)
  })

  it('only lets an admin kick members', async () => {
    const asMember = await request(app).post(`/api/rooms/${room._id}/members/${alice.user._id}/kick`).set(bob.auth)
    expect(asMember.status).toBe(403)

    const asAdmin = await request(app).post(`/api/rooms/${room._id}/members/${bob.user._id}/kick`).set(alice.auth)
    expect(asAdmin.status).toBe(200)
    const updated = await Room.findById(room._id)
    expect(updated.members.map((m) => m.user.toString())).not.toContain(bob.user._id.toString())
  })

  it('only lets the creator delete the room', async () => {
    const asMember = await request(app).delete(`/api/rooms/${room._id}`).set(bob.auth)
    expect(asMember.status).toBe(403)

    const asCreator = await request(app).delete(`/api/rooms/${room._id}`).set(alice.auth)
    expect(asCreator.status).toBe(200)
    expect((await Room.findById(room._id)).isActive).toBe(false)
  })

  it('turns an invite code into a join request that the admin approves', async () => {
    const res = await request(app).post('/api/rooms/join').set(outsider.auth).send({ inviteCode: room.inviteCode })
    expect(res.status).toBe(200)

    let updated = await Room.findById(room._id)
    expect(updated.members.map((m) => m.user.toString())).not.toContain(outsider.user._id.toString())
    expect(updated.joinRequests.find((r) => r.user.toString() === outsider.user._id.toString()).status).toBe('pending')

    const accept = await request(app)
      .post(`/api/rooms/${room._id}/requests/${outsider.user._id}/accept`)
      .set(alice.auth)
    expect(accept.status).toBe(200)

    updated = await Room.findById(room._id)
    expect(updated.members.map((m) => m.user.toString())).toContain(outsider.user._id.toString())
  })
})

describe('Messages', () => {
  let alice, bob, room

  beforeEach(async () => {
    alice = await createUser()
    bob = await createUser()
    room = await createRoom(alice.user, [bob.user])
  })

  it('paginates history with a cursor, oldest first within a page', async () => {
    for (let i = 1; i <= 5; i++) {
      await Message.create({ room: room._id, sender: alice.user._id, content: `m${i}` })
    }

    const page1 = await request(app).get(`/api/messages/${room._id}?limit=2`).set(bob.auth)
    expect(page1.body.messages.map((m) => m.content)).toEqual(['m4', 'm5'])
    expect(page1.body.hasMore).toBe(true)

    const before = page1.body.messages[0]._id
    const page2 = await request(app).get(`/api/messages/${room._id}?limit=2&before=${before}`).set(bob.auth)
    expect(page2.body.messages.map((m) => m.content)).toEqual(['m2', 'm3'])

    const page3 = await request(app)
      .get(`/api/messages/${room._id}?limit=2&before=${page2.body.messages[0]._id}`)
      .set(bob.auth)
    expect(page3.body.messages.map((m) => m.content)).toEqual(['m1'])
    expect(page3.body.hasMore).toBe(false)
  })

  it('only lets the sender or an admin delete a message', async () => {
    const msg = await Message.create({ room: room._id, sender: alice.user._id, content: 'mine' })

    const byBob = await request(app).delete(`/api/messages/${room._id}/${msg._id}`).set(bob.auth)
    expect(byBob.status).toBe(403)

    const bobMsg = await Message.create({ room: room._id, sender: bob.user._id, content: 'bob' })
    const byAdmin = await request(app).delete(`/api/messages/${room._id}/${bobMsg._id}`).set(alice.auth)
    expect(byAdmin.status).toBe(200)
  })
})
