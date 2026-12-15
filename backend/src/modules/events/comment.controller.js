import { Event } from './event.model.js'
import { eventPayload } from './event.serializer.js'
import { firstName, notify } from '../notifications/notify.js'
import { httpError } from '../../utils/httpError.js'

// A plan keeps its comments inside its own document, so we cap them
// to stop one document growing without limit.
const MAX_COMMENTS = 300

// POST /api/events/:eventId/comments   body: { body, parentId? }
// Comments are stored exactly as typed. React shows them as plain text,
// so HTML typed into a comment can never run as code.
export async function addComment(req, res) {
  const { body, parentId } = req.valid.body

  const event = await Event.findById(req.params.eventId)
  if (!event) throw httpError(404, 'NOT_FOUND', 'Plan not found.')
  if (event.status === 'cancelled') {
    throw httpError(409, 'NOT_JOINABLE', 'This plan was cancelled, so comments are closed.')
  }
  if (event.comments.length >= MAX_COMMENTS) {
    throw httpError(409, 'CONFLICT', 'This plan has reached its comment limit.')
  }

  // A reply must answer a top-level comment of THIS plan. That keeps replies one level deep.
  let parent = null
  if (parentId) {
    parent = event.comments.find((comment) => String(comment._id) === parentId)
    if (!parent || parent.parentId !== null) {
      throw httpError(400, 'VALIDATION_ERROR', 'You can only reply to a question on this plan.')
    }
  }

  const updated = await Event.findByIdAndUpdate(
    event._id,
    {
      $push: {
        comments: { authorId: req.user._id, body, parentId: parent ? parent._id : null, createdAt: new Date() },
      },
    },
    { returnDocument: 'after' },
  )

  // Tell the right person, but never the person who wrote the comment.
  const author = firstName(req.user)
  const link = `/events/${event._id}`
  if (parent && String(parent.authorId) !== String(req.user._id)) {
    await notify([parent.authorId], `${author} replied to your comment on ${event.title}.`, link)
  }
  if (!parent && String(event.hostId) !== String(req.user._id)) {
    await notify([event.hostId], `${author} commented on ${event.title}.`, link)
  }

  res.status(201).json(await eventPayload(updated, req.user._id))
}

// DELETE /api/events/:eventId/comments/:commentId — the author only.
// Deleting a question also deletes its replies.
export async function deleteComment(req, res) {
  const { eventId, commentId } = req.params

  const event = await Event.findById(eventId)
  if (!event) throw httpError(404, 'NOT_FOUND', 'Plan not found.')

  const comment = event.comments.find((item) => String(item._id) === commentId)
  if (!comment) throw httpError(404, 'NOT_FOUND', 'Comment not found.')
  if (String(comment.authorId) !== String(req.user._id)) {
    throw httpError(403, 'FORBIDDEN', 'You can only delete your own comments.')
  }

  // $pull removes every array item that matches: the comment, and any reply to it.
  const updated = await Event.findByIdAndUpdate(
    event._id,
    { $pull: { comments: { $or: [{ _id: comment._id }, { parentId: comment._id }] } } },
    { returnDocument: 'after' },
  )

  res.json(await eventPayload(updated, req.user._id))
}
