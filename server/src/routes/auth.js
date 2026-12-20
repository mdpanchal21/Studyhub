import { Router } from 'express'
import {
  register,
  login,
  getMe,
  updateMe,
  uploadAvatar,
  changePassword,
  avatarUploader,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js'
import { protect } from '../middleware/auth.js'
import { verificationLimiter, passwordResetLimiter } from '../middleware/rateLimiter.js'

const router = Router()

router.post('/register', register)
router.post('/login', login)
router.post('/verify-email', verificationLimiter, verifyEmail)
router.post('/resend-verification', verificationLimiter, resendVerification)
router.post('/forgot-password', passwordResetLimiter, forgotPassword)
router.post('/reset-password', passwordResetLimiter, resetPassword)
router.get('/me', protect, getMe)
router.patch('/me', protect, updateMe)
router.post('/me/avatar', protect, avatarUploader.single('avatar'), uploadAvatar)
router.post('/change-password', protect, changePassword)

export default router
