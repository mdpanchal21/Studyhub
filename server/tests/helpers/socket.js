import http from 'http'
import { io as ioClient } from 'socket.io-client'
import app from '../../src/app.js'
import setupSocket from '../../src/socket/index.js'

/** Starts the real app + Socket.IO server on a random port (no Redis adapter). */
export const startServer = async () => {
  const server = http.createServer(app)
  const io = setupSocket(server, app, { useRedisAdapter: false })
  await new Promise((resolve) => server.listen(0, resolve))
  const url = `http://localhost:${server.address().port}`

  const clients = []
  const connect = (token) =>
    new Promise((resolve, reject) => {
      const socket = ioClient(url, { auth: { token }, transports: ['websocket'], forceNew: true })
      clients.push(socket)
      socket.on('connect', () => resolve(socket))
      socket.on('connect_error', reject)
    })

  const stop = async () => {
    clients.forEach((c) => c.disconnect())
    io.close()
    await new Promise((resolve) => server.close(resolve))
  }

  return { server, io, url, connect, stop }
}

/** Resolves with the event payload, or `null` if it doesn't arrive within `ms`. */
export const waitFor = (socket, event, ms = 500) =>
  new Promise((resolve) => {
    const timer = setTimeout(() => {
      socket.off(event, handler)
      resolve(null)
    }, ms)
    const handler = (data) => {
      clearTimeout(timer)
      resolve(data)
    }
    socket.once(event, handler)
  })

/** Emits `join-room` and waits for the server's ack (or a short timeout if no ack is sent). */
export const joinRoom = (socket, roomId) =>
  new Promise((resolve) => {
    const timer = setTimeout(() => resolve(undefined), 300)
    socket.emit('join-room', roomId, (res) => {
      clearTimeout(timer)
      resolve(res)
    })
  })
