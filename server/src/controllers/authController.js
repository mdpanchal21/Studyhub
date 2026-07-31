import multer from 'multer'
import { CloudinaryStorage } from 'multer-storage-cloudinary'

import User from '../models/User.js'
import { generateToken } from '../utils/token.js'
import cloudinary from '../config/cloudinary.js'

const AVATAR_MAX_SIZE = 5 * 1024 * 1024

const avatarStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'studyhub/avatars',
    resource_type: 'image',
    allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
  },
})

export const avatarUploader = multer({
  storage: avatarStorage,
  limits: { fileSize: AVATAR_MAX_SIZE },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('Only image files are allowed'))
    }
  },
})

export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body
    const exists = await User.findOne({ email })
    if (exists) {
      return res.status(400).json({ message: 'Email already registered' })
    }
    const user = await User.create({ name, email, password })
    const token = generateToken(user._id)
    res.status(201).json({ user, token })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const login = async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email })
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }
    const token = generateToken(user._id)
    res.json({ user, token })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getMe = async (req, res) => {
  res.json({ user: req.user })
}

export const updateMe = async (req, res) => {
  try {
    const { name } = req.body
    if (name !== undefined && !name.trim()) {
      return res.status(400).json({ message: 'Name cannot be empty' })
    }
    const updates = {}
    if (name !== undefined) updates.name = name.trim()
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'Nothing to update' })
    }
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true })
    res.json({ user })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image uploaded' })
    }
    const oldAvatar = req.user.avatar
    if (oldAvatar) {
      const publicId = oldAvatar.split('/').slice(-1)[0].split('.')[0]
      await cloudinary.uploader.destroy(`studyhub/avatars/${publicId}`).catch(() => {})
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: req.file.path },
      { new: true }
    )
    res.json({ user })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' })
    }
    const user = await User.findById(req.user._id)
    if (user.password) {
      if (!currentPassword || !(await user.comparePassword(currentPassword))) {
        return res.status(401).json({ message: 'Current password is incorrect' })
      }
      if (currentPassword === newPassword) {
        return res.status(400).json({ message: 'New password must be different from the current one' })
      }
    }
    user.password = newPassword
    await user.save()
    res.json({ message: 'Password updated successfully' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
