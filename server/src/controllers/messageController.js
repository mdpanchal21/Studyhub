import Message from '../models/Message.js'
import File from '../models/File.js'
import cloudinary from '../config/cloudinary.js'

export const getMessages = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 100)
    const filter = { room: req.params.roomId }

    if (req.query.before) {
      filter._id = { $lt: req.query.before }
    }

    const raw = await Message.find(filter)
      .populate('sender', 'name email avatar')
      .sort({ _id: -1 })
      .limit(limit + 1)

    const hasMore = raw.length > limit
    if (hasMore) raw.pop()

    const messages = raw.reverse()

    res.json({ messages, hasMore })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const sendMessage = async (req, res) => {
  try {
    const { content, type, fileUrl, fileName, fileSize, fileType, mimeType, fileRef } = req.body
    const message = await Message.create({
      room: req.params.roomId,
      sender: req.user._id,
      content,
      type: type || 'text',
      fileUrl: fileUrl || null,
      fileName: fileName || null,
      fileSize: fileSize || null,
      fileType: fileType || null,
      mimeType: mimeType || null,
      fileRef: fileRef || null,
    })
    const populated = await message.populate('sender', 'name email avatar')
    res.status(201).json({ message: populated })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const deleteMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.id)
    if (!message) {
      return res.status(404).json({ message: 'Message not found' })
    }
    if (message.sender.toString() !== req.user._id.toString() && req.memberRole !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' })
    }

    if (message.fileRef) {
      const file = await File.findById(message.fileRef)
      if (file) {
        try {
          const publicId = file.fileUrl.split('/').slice(-1)[0].split('.')[0]
          await cloudinary.uploader.destroy(`studyhub/${file.room}/${publicId}`)
        } catch (e) {
          console.warn('[Message Delete] Cloudinary cleanup failed (ignored):', e.message || e)
        }
        await file.deleteOne()
      }
    }

    const roomId = message.room.toString()
    await message.deleteOne()

    const io = req.app.get('io')
    if (io) {
      io.to(roomId).emit('message-deleted', { messageId: req.params.id, roomId })
    }

    res.json({ message: 'Message deleted' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
