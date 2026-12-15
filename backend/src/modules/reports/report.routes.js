import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../../middleware/auth.js'
import { limitRequests } from '../../middleware/rateLimit.js'
import { objectId, validate } from '../../middleware/validate.js'
import { Report } from './report.model.js'

const router = Router()

const reportSchema = z
  .object({
    targetType: z.enum(['user', 'event', 'comment']),
    targetId: objectId,
    eventId: objectId.optional(),
  })
  // A comment lives inside a plan, so a comment report must say which plan.
  .refine((report) => report.targetType !== 'comment' || report.eventId, {
    message: 'Say which plan the comment is on.',
    path: ['eventId'],
  })

// At most 10 reports an hour per person.
const reportLimit = limitRequests({ minutes: 60, limit: 10, perUser: true })

// POST /api/reports   body: { targetType, targetId, eventId? }
router.post('/reports', requireAuth, reportLimit, validate({ body: reportSchema }), async (req, res) => {
  const { targetType, targetId, eventId } = req.valid.body
  await Report.create({ reporterId: req.user._id, targetType, targetId, eventId })
  res.status(201).json({ ok: true })
})

export default router
