import { Router } from 'express'
import {
  register,
  login,
  getMe,
  updateMe,
  uploadAvatar,
  changePassword,
  avatarUploader,
} from '../controllers/authController.js'
import { protect } from '../middleware/auth.js'

const router = Router()

router.post('/register', register)
router.post('/login', login)
router.get('/me', protect, getMe)
router.patch('/me', protect, updateMe)
router.post('/me/avatar', protect, avatarUploader.single('avatar'), uploadAvatar)
router.post('/change-password', protect, changePassword)

export default router
