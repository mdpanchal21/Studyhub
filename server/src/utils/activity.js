import Activity from '../models/Activity.js'
import Room from '../models/Room.js'

/**
 * Persist a "Recent activity" feed event for a user.
 * Denormalizes the room name so the feed still renders after a user leaves a room.
 * Failures are logged and swallowed — an activity event must never break the
 * primary action that triggered it.
 */
export const logActivity = async ({ userId, type, roomId, roomName, meta }) => {
  try {
    let name = roomName
    if (!name && roomId) {
      const room = await Room.findById(roomId).select('name')
      name = room?.name || ''
    }
    await Activity.create({
      user: userId,
      type,
      room: roomId,
      roomName: name,
      meta: meta || {},
    })
  } catch (error) {
    console.error('Activity log error:', error.message)
  }
}
