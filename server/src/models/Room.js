import mongoose from 'mongoose'

const roomSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  topic: { type: String, default: '' },
  subject: { type: String, default: '' },
  inviteCode: { type: String, unique: true },
  isPrivate: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  members: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['admin', 'moderator', 'member'], default: 'member' },
    joinedAt: { type: Date, default: Date.now },
  }],
  joinRequests: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
    requestedAt: { type: Date, default: Date.now },
  }],
  isActive: { type: Boolean, default: true },
  pinnedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  dailyRoomUrl: { type: String, default: null },
  dailyRoomName: { type: String, default: null },
}, { timestamps: true })

roomSchema.index({ isActive: 1, updatedAt: -1 })
roomSchema.index({ createdBy: 1, isActive: 1 })
roomSchema.index({ 'members.user': 1 })
roomSchema.index({ pinnedBy: 1 })

export default mongoose.model('Room', roomSchema)
