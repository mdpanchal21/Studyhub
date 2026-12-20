import multer from 'multer'
import { CloudinaryStorage } from 'multer-storage-cloudinary'

import User from '../models/User.js'
import { generateToken } from '../utils/token.js'
import cloudinary from '../config/cloudinary.js'
import { createToken, consumeToken, VERIFY_TOKEN_PREFIX, RESET_TOKEN_PREFIX, RESET_TOKEN_TTL_SECONDS } from '../utils/verificationToken.js'
import { verificationEmailTemplate, welcomeEmailTemplate, passwordResetEmailTemplate } from '../utils/emailTemplates.js'
import { addEmailJob } from '../queues/emailQueue.js'

const CLIENT_URL = process.env.CLIENT_URL?.split(',')[0].trim() || 'http://localhost:5173'

const normalizeEmail = (email) => String(email || '').toLowerCase().trim()

const sendVerificationEmail = async (user) => {
  const token = await createToken(VERIFY_TOKEN_PREFIX, user._id)
  const verifyUrl = `${CLIENT_URL}/verify-email?token=${token}`
  await addEmailJob({
    to: user.email,
    subject: 'Verify your StudyHub account',
    html: verificationEmailTemplate(user.name || 'there', verifyUrl),
  })
}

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
    const normalizedEmail = normalizeEmail(email)
    const exists = await User.findOne({ email: normalizedEmail })
    if (exists) {
      return res.status(400).json({ message: 'Email already registered' })
    }
    let user
    try {
      user = await User.create({ name, email: normalizedEmail, password })
    } catch (err) {
      if (err.code === 11000) {
        return res.status(400).json({ message: 'Email already registered' })
      }
      throw err
    }
    await sendVerificationEmail(user)
    res.status(201).json({
      message: 'Account created. Please check your email to verify your account.',
      email: user.email,
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const login = async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email: normalizeEmail(email) })
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }
    if (!user.isVerified) {
      return res.status(403).json({
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email before signing in. Check your inbox for the verification link.',
      })
    }
    const token = generateToken(user._id)
    res.json({ user, token })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.body
    if (!token) {
      return res.status(400).json({ message: 'Verification token is required' })
    }
    const userId = await consumeToken(VERIFY_TOKEN_PREFIX, token)
    if (!userId) {
      return res.status(400).json({ message: 'Invalid or expired verification link' })
    }
    const user = await User.findById(userId)
    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired verification link' })
    }
    if (!user.isVerified) {
      user.isVerified = true
      await user.save()
      await addEmailJob({
        to: user.email,
        subject: 'Welcome to StudyHub',
        html: welcomeEmailTemplate(user.name || 'there'),
      })
    }
    res.json({ message: 'Email verified successfully. You can now sign in.' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const resendVerification = async (req, res) => {
  try {
    const { email } = req.body
    const user = await User.findOne({ email: normalizeEmail(email) })
    if (user && !user.isVerified && !user.googleId) {
      await sendVerificationEmail(user)
    }
    res.json({ message: 'If that email needs verification, a new link has been sent.' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body
    const user = await User.findOne({ email: normalizeEmail(email) })
    if (user) {
      const token = await createToken(RESET_TOKEN_PREFIX, user._id, RESET_TOKEN_TTL_SECONDS)
      const resetUrl = `${CLIENT_URL}/reset-password?token=${token}`
      await addEmailJob({
        to: user.email,
        subject: 'Reset your StudyHub password',
        html: passwordResetEmailTemplate(user.name || 'there', resetUrl),
      })
    }
    res.json({ message: 'If that email is registered, a password reset link has been sent.' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' })
    }
    const userId = await consumeToken(RESET_TOKEN_PREFIX, token)
    if (!userId) {
      return res.status(400).json({ message: 'Invalid or expired reset link' })
    }
    const user = await User.findById(userId)
    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset link' })
    }
    user.password = newPassword
    await user.save()
    res.json({ message: 'Password updated successfully. You can now sign in with your new password.' })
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
