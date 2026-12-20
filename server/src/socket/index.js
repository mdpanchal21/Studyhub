import { Server } from 'socket.io'
import { createAdapter } from '@socket.io/redis-adapter'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import User from '../models/User.js'
import Room from '../models/Room.js'
import redis from '../config/redis.js'

let io

export const getIO = () => io

const setupSocket = (server, app, { useRedisAdapter = true } = {}) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL.split(','),
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['polling', 'websocket'],
  })

  // The Redis adapter fans events out across server instances. Tests run a
  // single in-process server, so they disable it to avoid needing real Redis.
  if (useRedisAdapter) {
    const subClient = redis.duplicate()
    subClient.on('error', (err) => {
      if (err.code === 'ECONNRESET' || err.message?.includes('ECONNRESET')) return
      console.error('Socket subClient Redis error:', err.message || err)
    })
    io.adapter(createAdapter(redis, subClient))
  }

  app.set('io', io)

  const onlineUsers = new Map()

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token
      if (!token) return next(new Error('No token'))
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      const user = await User.findById(decoded.id).select('-password')
      if (!user) return next(new Error('User not found'))
      socket.user = user
      next()
    } catch {
      next(new Error('Invalid token'))
    }
  })

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString()
    console.log(`[Socket] Connected: ${socket.user.name} (${socket.id})`)

    onlineUsers.set(userId, socket.id)

    socket.join(userId)

    const joinedRooms = new Set()

    // Joining a Socket.IO room is what lets a client receive that room's
    // events, so it gets the same membership check as the REST API.
    socket.on('join-room', async (roomId, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {}
      try {
        if (!mongoose.isValidObjectId(roomId)) {
          return reply({ ok: false, error: 'Invalid room id' })
        }
        const isMember = await Room.exists({ _id: roomId, isActive: true, 'members.user': socket.user._id })
        if (!isMember) {
          return reply({ ok: false, error: 'Not a member of this room' })
        }
        socket.join(roomId)
        joinedRooms.add(roomId)
        socket.to(roomId).emit('user-online', {
          userId: socket.user._id,
          name: socket.user.name,
        })
        reply({ ok: true })
      } catch (err) {
        console.error('[Socket] join-room error:', err.message)
        reply({ ok: false, error: 'Could not join room' })
      }
    })

    socket.on('leave-room', (roomId) => {
      if (!joinedRooms.has(roomId)) return
      socket.leave(roomId)
      joinedRooms.delete(roomId)
      socket.to(roomId).emit('user-offline', {
        userId: socket.user._id,
        name: socket.user.name,
      })
    })

    // Typing indicators are the only events clients may send to a room. They
    // carry no client-supplied content, and only rooms this socket joined
    // (after the membership check) are accepted.
    socket.on('typing', (data) => {
      if (!joinedRooms.has(data?.roomId)) return
      socket.to(data.roomId).emit('user-typing', {
        userId: socket.user._id,
        name: socket.user.name,
      })
    })

    socket.on('stop-typing', (data) => {
      if (!joinedRooms.has(data?.roomId)) return
      socket.to(data.roomId).emit('user-stop-typing', {
        userId: socket.user._id,
      })
    })

    // Messages, doubts, sessions and files are broadcast by the REST
    // controllers after they save to the database. Clients cannot relay them.

    // ─── Disconnect ────────────────────────────────────────────────────────

    socket.on('disconnect', (reason) => {
      onlineUsers.delete(userId)

      joinedRooms.forEach((roomId) => {
        io.to(roomId).emit('user-offline', {
          userId: socket.user._id,
          name: socket.user.name,
        })
      })

      console.log(`[Socket] Disconnected: ${socket.user.name} (reason: ${reason})`)
    })
  })

  return io
}

export default setupSocket
