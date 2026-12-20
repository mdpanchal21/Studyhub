import { getAIResponse, getAIResponseStructured } from '../config/ai.js'
import Flashcard from '../models/Flashcard.js'
import Room from '../models/Room.js'
import { buildAskPrompt, buildExplainPrompt, buildQuizPrompt } from '../utils/prompts.js'

export const askAI = async (req, res) => {
  try {
    const { question } = req.body
    const result = await getAIResponse(buildAskPrompt(question))
    res.json({ answer: result.text })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const explainDoubt = async (req, res) => {
  try {
    // Loaded and access-checked by checkDoubtRoomMember
    const doubt = req.doubt
    const prompt = buildExplainPrompt(doubt)
    const result = await getAIResponse(prompt)
    doubt.aiAnswer = result.text
    doubt.status = 'ai_answered'
    await doubt.save()
    res.json({ doubt })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const generateQuiz = async (req, res) => {
  try {
    const { topic, roomId, count = 5, topics } = req.body
    let flashcards = []
    if (roomId) {
      // A room's flashcards are only used as quiz context for its members.
      const isMember = await Room.exists({ _id: roomId, isActive: true, 'members.user': req.user._id })
      if (!isMember) {
        return res.status(403).json({ message: 'Not a member of this room' })
      }
      const filter = { room: roomId }
      if (topics && topics.length > 0) filter.topic = { $in: topics }
      flashcards = await Flashcard.find(filter).limit(100)
    }
    const label = topics && topics.length > 0 ? topics.join(', ') : topic
    const prompt = buildQuizPrompt({ label, count, flashcards })
    const questions = await getAIResponseStructured(prompt, {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          correctAnswer: { type: 'string' },
          explanation: { type: 'string' },
        },
        required: ['question', 'options', 'correctAnswer', 'explanation'],
      },
    })
    res.json({ questions })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
