import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import { aiQuota } from '../middleware/aiQuota.js'
import { validateRoadmap } from '../middleware/validate.js'
import { createRoadmap, getLatestRoadmap, generateRoadmapStream, listRoadmaps, getRoadmapById } from '../controllers/roadmapController.js'

const router = Router()

router.use(protect)
router.get('/', listRoadmaps)
router.get('/latest', getLatestRoadmap)
router.get('/:id', getRoadmapById)
router.post('/generate', validateRoadmap, aiQuota, generateRoadmapStream)
router.post('/', validateRoadmap, aiQuota, createRoadmap)

export default router