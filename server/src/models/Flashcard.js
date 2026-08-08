import mongoose from 'mongoose'

const flashcardSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room' },
  topic: { type: String },
  question: { type: String, required: true },
  answer: { type: String, required: true },
  nextReview: { type: Date, default: Date.now },
}, { timestamps: true })

flashcardSchema.index({ user: 1, nextReview: 1 })
flashcardSchema.index({ room: 1 })

export default mongoose.model('Flashcard', flashcardSchema)
