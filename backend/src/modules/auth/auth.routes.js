import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { limitRequests } from '../../middleware/rateLimit.js'
import { validate } from '../../middleware/validate.js'
import { getMe, login, logout, register } from './auth.controller.js'
import { loginSchema, registerSchema } from './auth.validators.js'

const router = Router()

// At most 20 sign-up or login attempts per 15 minutes from one address,
// which makes guessing passwords very slow.
const authLimit = limitRequests({ minutes: 15, limit: 20 })

router.post('/auth/register', authLimit, validate({ body: registerSchema }), register)
router.post('/auth/login', authLimit, validate({ body: loginSchema }), login)
router.post('/auth/logout', logout)
router.get('/auth/me', requireAuth, getMe)

export default router
