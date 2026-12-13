import mongoose from 'mongoose'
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
    const { content, type, fileRef } = req.body

    // File details always come from the stored File record, never from the
    // client, so a message can't point at another room's file or an outside URL.
    let attachment = {}
    if (fileRef || type === 'file' || type === 'image') {
      if (!fileRef || !mongoose.isValidObjectId(fileRef)) {
        return res.status(400).json({ message: 'A valid fileRef is required for file messages' })
      }
      const file = await File.findById(fileRef)
      if (!file || file.room.toString() !== req.params.roomId) {
        return res.status(400).json({ message: 'File not found in this room' })
      }
      attachment = {
        fileRef: file._id,
        fileUrl: file.fileUrl,
        fileName: file.fileName,
        fileSize: file.fileSize,
        fileType: file.fileType,
        mimeType: file.mimeType,
      }
    }

    const message = await Message.create({
      room: req.params.roomId,
      sender: req.user._id,
      content,
      type: type || 'text',
      ...attachment,
    })
    const populated = await message.populate('sender', 'name email avatar')

    // Broadcast from the server after saving. The sender already has the
    // message from this response, so their sockets (in their user room) are skipped.
    req.app.get('io')
      ?.to(req.params.roomId)
      .except(req.user._id.toString())
      .emit('new-message', populated)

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
