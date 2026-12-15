import { Router } from 'express'
import { optionalAuth, requireAuth } from '../../middleware/auth.js'
import { limitRequests } from '../../middleware/rateLimit.js'
import { validate } from '../../middleware/validate.js'
import {
  answerGuestRequest,
  answerJoinRequest,
  askToBringGuest,
  cancelEvent,
  createEvent,
  getEvent,
  getMyEvents,
  getNearbyEvents,
  join,
  leave,
} from './event.controller.js'
import { addComment, deleteComment } from './comment.controller.js'
import { checkIn } from './attendance.controller.js'
import {
  checkInSchema,
  commentSchema,
  createEventSchema,
  guestRequestSchema,
  nearbyQuerySchema,
  respondSchema,
} from './event.validators.js'

const router = Router()

// 10 check-in attempts per 15 minutes per person, so nobody can guess the code.
const checkInLimit = limitRequests({ minutes: 15, limit: 10, perUser: true })

// ----- Plans (Module 05) and discovery (Module 06) -----
// /events/mine and /events/nearby must come BEFORE /events/:eventId,
// otherwise Express would treat "mine" and "nearby" as plan IDs.
router.get('/events/mine', requireAuth, getMyEvents)
router.get('/events/nearby', optionalAuth, validate({ query: nearbyQuerySchema }), getNearbyEvents)
router.post('/events', requireAuth, validate({ body: createEventSchema }), createEvent)
router.get('/events/:eventId', optionalAuth, getEvent)
router.post('/events/:eventId/cancel', requireAuth, cancelEvent)

// ----- Joining, requests and guests (Module 07) -----
router.post('/events/:eventId/join', requireAuth, join)
router.post('/events/:eventId/leave', requireAuth, leave)
router.patch('/events/:eventId/requests/:userId', requireAuth, validate({ body: respondSchema }), answerJoinRequest)
router.post('/events/:eventId/guest-requests', requireAuth, validate({ body: guestRequestSchema }), askToBringGuest)
router.patch(
  '/events/:eventId/guest-requests/:requestId',
  requireAuth,
  validate({ body: respondSchema }),
  answerGuestRequest,
)

// ----- Comments (Module 08) -----
router.post('/events/:eventId/comments', requireAuth, validate({ body: commentSchema }), addComment)
router.delete('/events/:eventId/comments/:commentId', requireAuth, deleteComment)

// ----- Check-in (Module 10) -----
router.post('/events/:eventId/check-in', requireAuth, checkInLimit, validate({ body: checkInSchema }), checkIn)

export default router
