import { User } from './user.model.js'
import { buildProfile } from './people.js'
import { Event } from '../events/event.model.js'
import { eventsPayload } from '../events/event.serializer.js'
import { httpError } from '../../utils/httpError.js'

// The only fields a person may change on their own profile.
const EDITABLE_FIELDS = ['name', 'occupation', 'bio', 'interests', 'area', 'ageRange']

// GET /api/users/:userId
// Returns the profile, plus the upcoming plans they host (the "Hosting next" list).
export async function getUserProfile(req, res) {
  const user = await User.findById(req.params.userId)
  if (!user) throw httpError(404, 'NOT_FOUND', 'Nobody here by that name.')

  const hosting = await Event.find({ hostId: user._id, status: 'open', startAt: { $gt: new Date() } })
    .sort({ startAt: 1 })
    .limit(20)

  const { events, people } = await eventsPayload(hosting, req.user._id)
  res.json({ user: await buildProfile(user), events, people })
}

// PATCH /api/users/me
export async function updateMyProfile(req, res) {
  // Build the update from the allowed keys only. We never pass the request body
  // straight to Mongoose: someone could send { "passwordHash": "..." }.
  const changes = {}
  for (const field of EDITABLE_FIELDS) {
    if (req.valid.body[field] !== undefined) {
      changes[field] = req.valid.body[field]
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, { $set: changes }, { returnDocument: 'after' })
  res.json({ user: await buildProfile(user) })
}
