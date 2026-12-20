import User from '../../src/models/User.js'
import Room from '../../src/models/Room.js'
import Doubt from '../../src/models/Doubt.js'
import File from '../../src/models/File.js'
import { generateToken } from '../../src/utils/token.js'

let seq = 0

export const createUser = async (overrides = {}) => {
  seq += 1
  const user = await User.create({
    name: `User ${seq}`,
    email: `user${seq}@test.dev`,
    password: 'password123',
    isVerified: true,
    ...overrides,
  })
  return { user, token: generateToken(user._id), auth: { Authorization: `Bearer ${generateToken(user._id)}` } }
}

/** Creates a room owned by `admin`, with `members` added as plain members. */
export const createRoom = async (admin, members = [], overrides = {}) => {
  seq += 1
  return Room.create({
    name: `Room ${seq}`,
    inviteCode: `CODE${seq}${Date.now()}`,
    isPrivate: true,
    createdBy: admin._id,
    members: [
      { user: admin._id, role: 'admin' },
      ...members.map((m) => ({ user: m._id, role: 'member' })),
    ],
    ...overrides,
  })
}

export const createDoubt = (room, user, overrides = {}) =>
  Doubt.create({ room: room._id, user: user._id, title: 'What is a closure?', description: 'Explain please', ...overrides })

export const createFile = (room, uploader, overrides = {}) => {
  seq += 1
  return File.create({
    room: room._id,
    uploader: uploader._id,
    fileName: `notes${seq}.pdf`,
    fileUrl: `https://res.cloudinary.com/demo/image/upload/v1700000000/studyhub/${room._id}/notes${seq}.pdf`,
    fileType: 'pdf',
    fileSize: 1024,
    mimeType: 'application/pdf',
    ...overrides,
  })
}
