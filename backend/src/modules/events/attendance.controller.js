import { Event, hasSeat } from './event.model.js'
import { eventPayload } from './event.serializer.js'
import { httpError } from '../../utils/httpError.js'

// POST /api/events/:eventId/check-in   body: { code }
// Proves who actually showed up. Only people who checked in can rate each other later.
export async function checkIn(req, res) {
  const event = await Event.findById(req.params.eventId)
  if (!event) throw httpError(404, 'NOT_FOUND', 'Plan not found.')

  // Who: the host and confirmed members.
  if (!hasSeat(event, req.user._id)) {
    throw httpError(403, 'FORBIDDEN', 'Only people with a seat can check in.')
  }

  // When: only while the plan is happening (startAt ≤ now < endAt).
  const now = new Date()
  const isLive = event.status === 'open' && event.startAt <= now && now < event.endAt
  if (!isLive) {
    throw httpError(409, 'CHECK_IN_CLOSED', 'Check-in is only open while the plan is happening.')
  }

  // The code is not case-sensitive: "k7px2m" works for "K7PX2M".
  if (req.valid.body.code.toUpperCase() !== event.checkInCode) {
    throw httpError(400, 'WRONG_CODE', 'That code does not match. Ask the host to show it again.')
  }

  // Check in this person AND the host. The host shares the code and has no form
  // of their own; once someone checks in, the plan clearly happened.
  // $addToSet never adds the same person twice.
  const updated = await Event.findByIdAndUpdate(
    event._id,
    { $addToSet: { checkedIn: { $each: [req.user._id, event.hostId] } } },
    { returnDocument: 'after' },
  )

  res.json(await eventPayload(updated, req.user._id))
}
