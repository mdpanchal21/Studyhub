import 'dotenv/config'
import mongoose from 'mongoose'
import User from '../src/models/User.js'
import Room from '../src/models/Room.js'
import Activity from '../src/models/Activity.js'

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
    console.error('No user found. Pass an email as the first argument, e.g.: node scripts/seedSixActivities.js you@email.com')
    process.exit(1)
  }
  console.log(`Seeding for: ${user.email} (${user._id})`)

  const room = await Room.findOneAndUpdate(
    { name: 'Seed Study Room' },
    {
      $setOnInsert: {
        name: 'Seed Study Room',
        description: 'Auto-generated room for testing the dashboard feed.',
        createdBy: user._id,
        members: [{ user: user._id, role: 'admin' }],
      },
    },
    { upsert: true, new: true }
  )

  await Activity.deleteMany({ user: user._id })

  const activities = [
    {
      user: user._id, type: 'session_completed', room: room._id, roomName: room.name,
      meta: { durationMinutes: 45, focusArea: 'Array algorithms' }, createdAt: hoursAgo(2),
    },
    {
      user: user._id, type: 'session_completed', room: room._id, roomName: room.name,
      meta: { durationMinutes: 25, focusArea: 'Sorting' }, createdAt: daysAgo(3),
    },
    {
      user: user._id, type: 'quiz_completed', room: room._id, roomName: room.name,
      meta: { score: 8, total: 10, topic: 'JavaScript Basics' }, createdAt: hoursAgo(4),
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
  ]
  await Activity.insertMany(activities)

  const counts = {}
  activities.forEach((a) => { counts[a.type] = (counts[a.type] || 0) + 1 })
  console.log('Inserted 6 activities:')
  console.log(counts)
  console.log('NOTE: roadmap_generated has 0 activities, so the Roadmaps filter will show the empty state.')

  await mongoose.disconnect()
  console.log('Done. Refresh the dashboard to check the feed and filters.')
}

seed().catch(async (err) => {
  console.error(err)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
