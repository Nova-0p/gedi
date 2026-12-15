import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../../middleware/auth.js'
import { limitRequests } from '../../middleware/rateLimit.js'
import { validate } from '../../middleware/validate.js'
import { getMessages, sendMessage } from './chat.controller.js'

const router = Router()

const messageSchema = z.object({
  body: z.string().trim().min(1, 'Write a message first.').max(1000),
})

// At most 30 messages a minute per person, so nobody can flood a chat.
const messageLimit = limitRequests({ minutes: 1, limit: 30, perUser: true })

router.get('/events/:eventId/messages', requireAuth, getMessages)
router.post('/events/:eventId/messages', requireAuth, messageLimit, validate({ body: messageSchema }), sendMessage)

export default router
