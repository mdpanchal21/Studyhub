import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import { checkRoomMember } from '../middleware/rbac.js'
import { upload, uploadFile, getFiles, deleteFile, downloadFile } from '../controllers/fileController.js'

const router = Router()

const handleUpload = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      const isNetwork = err.code === 'ENOTFOUND' || err.message?.includes('ENOTFOUND') || err.message?.includes('getaddrinfo')
      if (isNetwork) {
        return res.status(503).json({ message: 'File storage temporarily unavailable. Please try again.' })
      }
      return res.status(400).json({ message: err.message || 'Upload failed' })
    }
    next()
  })
}

router.use(protect)
router.get('/download', downloadFile)
router.post('/:roomId/upload', checkRoomMember, handleUpload, uploadFile)
router.get('/:roomId', checkRoomMember, getFiles)
router.delete('/:id', deleteFile)

export default router
