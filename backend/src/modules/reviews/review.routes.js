import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../../middleware/auth.js'
import { objectId, validate } from '../../middleware/validate.js'
import { REVIEW_TAGS } from '../../utils/lists.js'
import { getMyReviewedEvents, submitReviews } from './review.controller.js'

const router = Router()

const stars = z.number().int().min(1).max(5)

// One rating of one person.
const ratingSchema = z.object({
  revieweeId: objectId,
  overall: stars, // required
  reliability: stars.optional(), // optional: leave it out when not given
  respect: stars.optional(),
  tags: z.array(z.enum(REVIEW_TAGS)).max(REVIEW_TAGS.length).default([]),
  note: z.string().trim().max(280).default(''),
})

// A plan has at most 12 seats, so at most 11 other people to rate.
const submitSchema = z.object({
  reviews: z.array(ratingSchema).min(1, 'Rate at least one person.').max(11),
})

router.post('/events/:eventId/reviews', requireAuth, validate({ body: submitSchema }), submitReviews)
router.get('/reviews/mine', requireAuth, getMyReviewedEvents)

export default router
