import 'dotenv/config'
import mongoose from 'mongoose'
import User from '../src/models/User.js'
import Room from '../src/models/Room.js'
import Activity from '../src/models/Activity.js'

const TYPES = ['session_completed', 'quiz_completed', 'doubt_asked', 'doubt_resolved', 'flashcards_created', 'roadmap_generated']

const TOPICS = ['JavaScript Basics', 'DSA', 'React Hooks', 'System Design', 'DBMS', 'Operating Systems', 'Machine Learning', 'REST APIs']
const FOCUS_AREAS = ['Array algorithms', 'Sorting', 'Recursion', 'State management', 'SQL queries', 'Binary trees']
const ROADMAP_TITLES = ['Full-Stack Developer Roadmap', 'Frontend Engineer Roadmap', 'Backend Engineer Roadmap', 'Data Science Roadmap', 'DevOps Roadmap']

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
const randPick = (arr) => arr[Math.floor(Math.random() * arr.length)]

const buildActivity = (type, user, room) => {
  const base = { user: user._id, type }
  if (type === 'session_completed') {
    return {
      ...base, room: room._id, roomName: room.name,
      meta: { durationMinutes: randInt(15, 120), focusArea: randPick(FOCUS_AREAS) },
    }
  }
  if (type === 'quiz_completed') {
    return {
      ...base, room: room._id, roomName: room.name,
      meta: { score: randInt(0, 10), total: 10, topic: randPick(TOPICS) },
    }
  }
  if (type === 'doubt_asked' || type === 'doubt_resolved') {
    return { ...base, room: room._id, roomName: room.name, meta: {} }
  }
  if (type === 'flashcards_created') {
    return {
      ...base, room: room._id, roomName: room.name,
      meta: { count: randInt(5, 30), topic: randPick(TOPICS) },
    }
  }
  return { ...base, meta: { title: randPick(ROADMAP_TITLES) } }
}

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI)
  console.log('Connected to MongoDB')

  const targetEmail = process.argv[2]
  const user = targetEmail
    ? await User.findOne({ email: targetEmail })
    : await User.findOne().sort({ createdAt: 1 })

  if (!user) {
    console.error('No user found. Pass an email as the first argument, e.g.: node scripts/seedManyActivities.js you@email.com')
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

  const NOW = Date.now()
  const DAYS = 10
  const docs = []
  for (let i = 0; i < 100; i++) {
    const type = TYPES[i % TYPES.length]
    const doc = buildActivity(type, user, room)
    doc.createdAt = new Date(NOW - randInt(0, DAYS * 24 * 3600 * 1000))
    docs.push(doc)
  }
  await Activity.insertMany(docs)

  const counts = {}
  docs.forEach((d) => { counts[d.type] = (counts[d.type] || 0) + 1 })
  console.log(`Inserted 100 activities over the last ${DAYS} days:`)
  console.log(counts)

  await mongoose.disconnect()
  console.log('Done. Refresh the dashboard to see the feed.')
}

seed().catch(async (err) => {
  console.error(err)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
