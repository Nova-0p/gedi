import { Review } from './review.model.js'
import { Event } from '../events/event.model.js'
import { httpError } from '../../utils/httpError.js'

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

// POST /api/events/:eventId/reviews
// body: { reviews: [{ revieweeId, overall, reliability?, respect?, tags, note? }] }
//
// The frontend only hides the form; the rules are checked again here,
// because anyone can send a request straight to the API.
export async function submitReviews(req, res) {
  const myId = String(req.user._id)
  const { reviews } = req.valid.body

  const event = await Event.findById(req.params.eventId)
  if (!event) throw httpError(404, 'NOT_FOUND', 'Plan not found.')

  // Rule 1: the plan is over and was not cancelled.
  const now = Date.now()
  if (event.status === 'cancelled') {
    throw httpError(409, 'REVIEW_WINDOW_CLOSED', 'Cancelled plans cannot be rated.')
  }
  if (event.endAt.getTime() > now) {
    throw httpError(409, 'REVIEW_WINDOW_CLOSED', 'Ratings open once the plan is over.')
  }

  // Rule 2: it ended at most 7 days ago.
  if (now - event.endAt.getTime() > SEVEN_DAYS_MS) {
    throw httpError(409, 'REVIEW_WINDOW_CLOSED', 'The 7 days to rate this plan are over.')
  }

  // Rule 3: you checked in.
  const checkedIn = event.checkedIn.map(String)
  if (!checkedIn.includes(myId)) {
    throw httpError(403, 'NOT_CHECKED_IN', 'Only people who checked in can rate.')
  }

  // Rule 4: everyone you rate also checked in, you do not rate yourself,
  // and nobody is rated twice in one go.
  const ratedIds = new Set()
  for (const review of reviews) {
    if (review.revieweeId === myId) {
      throw httpError(400, 'VALIDATION_ERROR', 'You cannot rate yourself.')
    }
    if (!checkedIn.includes(review.revieweeId)) {
      throw httpError(400, 'VALIDATION_ERROR', 'You can only rate people who checked in.')
    }
    if (ratedIds.has(review.revieweeId)) {
      throw httpError(400, 'VALIDATION_ERROR', 'Each person can only be rated once.')
    }
    ratedIds.add(review.revieweeId)
  }

  // Rule 5: one go per plan.
  const alreadyReviewed = await Review.exists({ eventId: event._id, reviewerId: req.user._id })
  if (alreadyReviewed) {
    throw httpError(409, 'ALREADY_REVIEWED', 'You have already rated the people from this plan.')
  }

  // Save them all at once.
  const docs = reviews.map((review) => ({
    eventId: event._id,
    reviewerId: req.user._id,
    revieweeId: review.revieweeId,
    overall: review.overall,
    reliability: review.reliability,
    respect: review.respect,
    tags: review.tags,
    note: review.note,
    eventEndAt: event.endAt,
  }))
  try {
    await Review.insertMany(docs)
  } catch (error) {
    // Two submissions at the same moment: the unique index stops the second one.
    if (error.code === 11000) {
      throw httpError(409, 'ALREADY_REVIEWED', 'You have already rated the people from this plan.')
    }
    throw error
  }

  // "Hidden until they rate you too": if the other person already rated me for
  // this plan, both reviews become visible now.
  for (const review of reviews) {
    const theirReview = await Review.exists({
      eventId: event._id,
      reviewerId: review.revieweeId,
      revieweeId: req.user._id,
    })
    if (theirReview) {
      await Review.updateMany(
        {
          eventId: event._id,
          $or: [
            { reviewerId: req.user._id, revieweeId: review.revieweeId },
            { reviewerId: review.revieweeId, revieweeId: req.user._id },
          ],
        },
        { $set: { revealed: true } },
      )
    }
  }

  res.status(201).json({ ok: true })
}

// GET /api/reviews/mine — the plans I have already rated, so the frontend can hide the form.
export async function getMyReviewedEvents(req, res) {
  const eventIds = await Review.distinct('eventId', { reviewerId: req.user._id })
  res.json({ eventIds: eventIds.map(String) })
}
