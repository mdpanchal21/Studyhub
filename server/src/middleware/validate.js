import { body, validationResult } from 'express-validator'

/** Sends the first validation error as a 400, in the API's usual `{ message }` shape. */
export const handleValidation = (req, res, next) => {
  const result = validationResult(req)
  if (!result.isEmpty()) {
    const errors = result.array()
    return res.status(400).json({ message: errors[0].msg, errors })
  }
  next()
}

const text = (field, max, { optional = false } = {}) => {
  const chain = body(field)
  return (optional ? chain.optional({ values: 'falsy' }) : chain)
    .isString().withMessage(`${field} must be text`)
    .bail()
    .trim()
    .isLength({ min: 1, max })
    .withMessage(`${field} is required and must be at most ${max} characters`)
}

const topicList = (field) =>
  body(field)
    .optional({ values: 'falsy' })
    .custom((value) => {
      const items = Array.isArray(value) ? value : String(value).split(',')
      if (items.length > 50) throw new Error(`${field} can have at most 50 items`)
      if (items.some((t) => typeof t !== 'string' || t.length > 100)) {
        throw new Error(`Each item in ${field} must be text of at most 100 characters`)
      }
      return true
    })

export const validateAsk = [text('question', 2000), handleValidation]

export const validateQuiz = [
  text('topic', 300, { optional: true }),
  body('topics').optional().isArray({ max: 20 }).withMessage('topics can have at most 20 items'),
  body('topics.*').isString().trim().isLength({ min: 1, max: 100 }).withMessage('Each topic must be at most 100 characters'),
  body('count').optional().isInt({ min: 1, max: 20 }).withMessage('count must be between 1 and 20').toInt(),
  body('roomId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid roomId'),
  body().custom((b) => {
    if (!b.topic && !(Array.isArray(b.topics) && b.topics.length)) throw new Error('A topic is required')
    return true
  }),
  handleValidation,
]

export const validateDoubt = [
  text('title', 200),
  body('description').optional().isString().withMessage('description must be text').trim()
    .isLength({ max: 5000 }).withMessage('description must be at most 5000 characters'),
  handleValidation,
]

export const validateFlashcardTopic = [text('topic', 100), handleValidation]

export const validateRoadmap = [
  text('targetRole', 100),
  text('currentLevel', 100),
  body('hoursPerDay').isFloat({ min: 0.5, max: 16 }).withMessage('hoursPerDay must be between 0.5 and 16').toFloat(),
  body('durationWeeks').isInt({ min: 1, max: 52 }).withMessage('durationWeeks must be between 1 and 52').toInt(),
  text('targetDate', 40, { optional: true }),
  topicList('knownTopics'),
  topicList('weakTopics'),
  handleValidation,
]
