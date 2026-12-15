import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { validate } from '../../middleware/validate.js'
import { getUserProfile, updateMyProfile } from './user.controller.js'
import { updateProfileSchema } from './user.validators.js'

const router = Router()

router.patch('/users/me', requireAuth, validate({ body: updateProfileSchema }), updateMyProfile)
router.get('/users/:userId', requireAuth, getUserProfile)

export default router
