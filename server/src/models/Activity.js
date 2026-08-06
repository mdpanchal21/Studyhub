import mongoose from 'mongoose'

const activitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      required: true,
      enum: [
        'session_completed',
        'quiz_completed',
        'doubt_asked',
        'doubt_resolved',
        'flashcards_created',
        'roadmap_generated',
      ],
    },
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room' },
    roomName: { type: String, default: '' },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
)

activitySchema.index({ user: 1, createdAt: -1 })

export default mongoose.model('Activity', activitySchema)
