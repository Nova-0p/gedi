import { Message, toMessageResponse } from './message.model.js'
import { Event, hasSeat } from '../events/event.model.js'
import { broadcastMessage } from '../../socket.js'
import { httpError } from '../../utils/httpError.js'

// Only the host and confirmed members ("people with a seat") may use a plan's chat.
async function findEventForChat(eventId, user) {
  const event = await Event.findById(eventId)
  if (!event) throw httpError(404, 'NOT_FOUND', 'Plan not found.')
  if (!hasSeat(event, user._id)) {
    throw httpError(403, 'FORBIDDEN', 'The group chat opens once you have a seat.')
  }
  return event
}

// GET /api/events/:eventId/messages — the last 100 messages, oldest first.
export async function getMessages(req, res) {
  const event = await findEventForChat(req.params.eventId, req.user)

  // Take the newest 100, then flip them so the oldest comes first, as a chat reads.
  const newestFirst = await Message.find({ eventId: event._id }).sort({ createdAt: -1 }).limit(100)
  const messages = newestFirst.reverse()

  res.json({ messages: messages.map(toMessageResponse) })
}

// POST /api/events/:eventId/messages   body: { body }
export async function sendMessage(req, res) {
  const event = await findEventForChat(req.params.eventId, req.user)

  // A cancelled plan's chat can still be read, but not written to.
  if (event.status === 'cancelled') {
    throw httpError(403, 'CHAT_READ_ONLY', 'This plan was cancelled, so its chat is closed.')
  }

  const saved = await Message.create({ eventId: event._id, senderId: req.user._id, body: req.valid.body.body })
  const message = toMessageResponse(saved)

  // Push it to everyone who has this chat open right now (the sender's other tabs too).
  broadcastMessage(event._id, message)

  res.status(201).json({ message })
}
