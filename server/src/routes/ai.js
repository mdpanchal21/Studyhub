import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import { checkDoubtRoomMember } from '../middleware/rbac.js'
import { aiQuota } from '../middleware/aiQuota.js'
import { validateAsk, validateQuiz } from '../middleware/validate.js'
import { askAI, explainDoubt, generateQuiz } from '../controllers/aiController.js'

const router = Router()

router.use(protect)
router.post('/ask', validateAsk, aiQuota, askAI)
router.post('/explain/:id', checkDoubtRoomMember, aiQuota, explainDoubt)
router.post('/quiz', validateQuiz, aiQuota, generateQuiz)

export default router
