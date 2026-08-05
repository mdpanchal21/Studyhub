import Room from '../models/Room.js'
import StudySession from '../models/StudySession.js'
import Quiz from '../models/Quiz.js'
import Notification from '../models/Notification.js'

/**
 * GET /api/dashboard
 *
 * Aggregates all the data the Dashboard page needs into a single response
 * by firing every underlying DB query concurrently via Promise.all.
 *
 * If any individual query fails we fall back to a safe default so the rest
 * of the dashboard still renders — only the failed slice returns its seed value.
 */
export const getDashboard = async (req, res) => {
  const userId = req.user._id

  // ── Individual query helpers (each returns its "slice" of the payload) ──
  // Rooms: count of rooms the user is a member of (active only)
  const fetchRoomsCount = async () => {
    return await Room.countDocuments({
      isActive: true,
      'members.user': userId,
    })
  }

  // Sessions: total count + the 6 most recent sessions (with room name)
  const fetchSessions = async () => {
    const [total, recent] = await Promise.all([
      StudySession.countDocuments({ user: userId }),
      StudySession.find({ user: userId })
        .populate('room', 'name')
        .sort({ createdAt: -1 })
        .limit(6),
    ])
    return { total, recent }
  }

  // Quizzes: count of quizzes the user has taken
  const fetchQuizCount = async () => {
    return await Quiz.countDocuments({ user: userId })
  }

  // Notifications: latest 10 notifications for the user
  const fetchNotifications = async () => {
    return await Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(10)
  }

  // Member roomIds: IDs of active rooms the user is still a member of.
  // Used by the client to decide whether the "recent activity" link to a room is clickable
  // (the user may have left a room after a past session was recorded).
  const fetchMemberRoomIds = async () => {
    const rooms = await Room.find({
      isActive: true,
      'members.user': userId,
    }).select('_id')
    return rooms.map((r) => r._id.toString())
  }

  // Fire all five slices concurrently
  const results = await Promise.allSettled([
    fetchRoomsCount(),
    fetchSessions(),
    fetchQuizCount(),
    fetchNotifications(),
    fetchMemberRoomIds(),
  ])

  // Destructure with safe fallbacks per slice
  const [roomsCount, sessions, quizCount, notifications, memberRoomIds] = results.map(
    (r) => (r.status === 'fulfilled' ? r.value : null)
  )

  res.json({
    roomsCount: roomsCount ?? 0,
    sessionsCount: sessions?.total ?? 0,
    sessions: sessions?.recent ?? [],
    quizCount: quizCount ?? 0,
    notifications: notifications ?? [],
    memberRoomIds: memberRoomIds ?? [],
  })
}
