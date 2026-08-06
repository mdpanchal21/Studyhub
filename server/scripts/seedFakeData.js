import 'dotenv/config'
import mongoose from 'mongoose'
import User from '../src/models/User.js'
import Room from '../src/models/Room.js'
import Activity from '../src/models/Activity.js'
import Notification from '../src/models/Notification.js'
import StudySession from '../src/models/StudySession.js'
import Quiz from '../src/models/Quiz.js'

const roomName = 'Seed Study Room'

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000)
const daysAgo = (d) => new Date(Date.now() - d * 86400 * 1000)

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI)
  console.log('Connected to MongoDB')

  const targetEmail = process.argv[2]
  const user = targetEmail
    ? await User.findOne({ email: targetEmail })
    : await User.findOne().sort({ createdAt: 1 })

  if (!user) {
    console.error('No user found.')
    if (!targetEmail) console.error('Pass an email as the first argument, e.g.: node scripts/seedFakeData.js test@example.com')
    process.exit(1)
  }
  console.log(`Seeding data for: ${user.email} (${user._id})`)

  const room = await Room.findOneAndUpdate(
    { name: roomName },
    {
      $setOnInsert: {
        name: roomName,
        description: 'Auto-generated room for testing the dashboard feed.',
        topic: 'Testing',
        subject: 'Testing',
        createdBy: user._id,
        members: [{ user: user._id, role: 'admin' }],
      },
    },
    { upsert: true, new: true }
  )

  await Activity.deleteMany({ user: user._id })
  await Notification.deleteMany({ user: user._id })

  const activities = [
    {
      user: user._id, type: 'session_completed', room: room._id, roomName: room.name,
      meta: { durationMinutes: 45, focusArea: 'Array algorithms' }, createdAt: hoursAgo(2),
    },
    {
      user: user._id, type: 'quiz_completed', room: room._id, roomName: room.name,
      meta: { score: 8, total: 10, topic: 'JavaScript Basics' }, createdAt: hoursAgo(5),
    },
    {
      user: user._id, type: 'doubt_asked', room: room._id, roomName: room.name,
      meta: {}, createdAt: daysAgo(1),
    },
    {
      user: user._id, type: 'doubt_resolved', room: room._id, roomName: room.name,
      meta: {}, createdAt: daysAgo(1),
    },
    {
      user: user._id, type: 'flashcards_created', room: room._id, roomName: room.name,
      meta: { count: 12, topic: 'DSA' }, createdAt: daysAgo(2),
    },
    {
      user: user._id, type: 'roadmap_generated',
      meta: { title: 'Full-Stack Developer Roadmap' }, createdAt: daysAgo(3),
    },
  ]
  await Activity.insertMany(activities)
  console.log(`Inserted ${activities.length} activity events (all 6 types, spread over Today/Yesterday/Earlier)`)

  const notifications = [
    { user: user._id, message: 'Your doubt in Seed Study Room was resolved.', type: 'doubt_resolved', isRead: false },
    { user: user._id, message: 'Alex invited you to join their study group.', type: 'room_invite', isRead: false },
    { user: user._id, message: 'You are on a 3-day study streak. Keep it up!', type: 'streak', isRead: false },
    { user: user._id, message: 'Sam requested to join Seed Study Room.', type: 'join_request', isRead: false },
    { user: user._id, message: 'New flashcards are ready in the Study Lab.', type: 'info', isRead: true },
    { user: user._id, message: 'Welcome to your study space.', type: 'info', isRead: true },
  ]
  for (let i = 0; i < notifications.length; i++) {
    notifications[i].createdAt = hoursAgo(i + 1)
  }
  await Notification.insertMany(notifications)
  console.log(`Inserted ${notifications.length} notifications (mixed types, read/unread)`)

  const hasSession = await StudySession.exists({ user: user._id })
  if (!hasSession) {
    await StudySession.create({
      user: user._id, room: room._id, startTime: hoursAgo(2),
      endTime: hoursAgo(2), durationMinutes: 45, focusArea: 'Array algorithms',
    })
    console.log('Inserted 1 StudySession (so the Sessions stat shows a value)')
  }

  const hasQuiz = await Quiz.exists({ user: user._id })
  if (!hasQuiz) {
    await Quiz.create({
      user: user._id, room: room._id, topic: 'JavaScript Basics',
      questions: [
        { question: 'What is 2 + 2?', options: ['2', '3', '4', '5'], correctAnswer: '4', explanation: 'Basic addition.' },
      ],
      results: [], score: 8, total: 10,
    })
    console.log('Inserted 1 Quiz (so the Quizzes stat shows a value)')
  }

  await mongoose.disconnect()
  console.log('Done. Refresh the dashboard to see all feed states.')
}

seed().catch(async (err) => {
  console.error(err)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
