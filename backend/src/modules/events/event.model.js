import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { CATEGORY_IDS } from '../../utils/lists.js'

const { ObjectId } = mongoose.Schema.Types

/*
  One plan. It has the same shape as the frontend's mock events, plus a GeoJSON
  `location` (for the radius search) and a stored `seatsTaken` count.

  Members, requests, comments and check-ins live INSIDE the plan's document.
  MongoDB changes one document in a single step that nothing can interrupt,
  so "take a seat only if one is free" can be one safe update
  (see participation.service.js). A plan has at most 12 seats, so these
  lists stay small.
*/

// `_id: false`: a membership is identified by its userId, it needs no ID of its own.
const memberSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'confirmed'], required: true },
    guests: { type: Number, default: 0 }, // approved +1s this member is bringing
  },
  { _id: false },
)

const guestRequestSchema = new mongoose.Schema({
  userId: { type: ObjectId, ref: 'User', required: true },
  count: { type: Number, default: 1 },
  note: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'approved', 'declined'], default: 'pending' },
})

const commentSchema = new mongoose.Schema({
  authorId: { type: ObjectId, ref: 'User', required: true },
  body: { type: String, required: true },
  parentId: { type: ObjectId, default: null }, // null for a question, or the _id of the question it answers
  createdAt: { type: Date, default: Date.now },
})

const eventSchema = new mongoose.Schema(
  {
    hostId: { type: ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    category: { type: String, enum: CATEGORY_IDS, required: true },
    art: { type: String }, // which cover drawing to use; the frontend falls back to `category`
    description: { type: String, required: true },
    guidelines: { type: String, default: '' },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    venue: { type: String, required: true },
    area: { type: String, default: '' },

    // GeoJSON point. Careful: the order is [longitude, latitude], the opposite
    // of how we usually say it out loud.
    location: {
      type: { type: String, enum: ['Point'], required: true },
      coordinates: { type: [Number], required: true },
    },

    meetingNote: { type: String, default: '' }, // only sent to people with a seat
    capacity: { type: Number, required: true }, // seats including the host
    // Always 1 (the host) + confirmed members + their approved guests.
    seatsTaken: { type: Number, default: 1 },
    joinMode: { type: String, enum: ['instant', 'approval'], required: true },
    guestsAllowed: { type: Boolean, default: false },
    cost: { type: Number, default: 0 },

    // Only 'open' or 'cancelled' is stored. Whether a plan is upcoming, live or
    // past is worked out from the clock, so it can never go out of date.
    status: { type: String, enum: ['open', 'cancelled'], default: 'open' },

    members: { type: [memberSchema], default: [] }, // the host is NOT in this list
    guestRequests: { type: [guestRequestSchema], default: [] },
    comments: { type: [commentSchema], default: [] },

    checkInCode: { type: String, default: makeCheckInCode }, // only ever sent to the host
    checkedIn: { type: [{ type: ObjectId, ref: 'User' }], default: [] }, // who actually showed up
  },
  { timestamps: true },
)

// Indexes make these searches fast:
eventSchema.index({ location: '2dsphere' }) // "plans within 5 km of here"
eventSchema.index({ hostId: 1 }) // "plans I host"
eventSchema.index({ 'members.userId': 1 }) // "plans I joined"

export const Event = mongoose.model('Event', eventSchema)

// ---------- Helpers about one plan ----------

// Letters and digits that are easy to read out loud: no 0/O and no 1/I.
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

// A random 6-character check-in code like "K7PX2M".
// crypto.randomBytes is unpredictable, unlike Math.random().
export function makeCheckInCode() {
  const bytes = crypto.randomBytes(6)
  let code = ''
  for (const byte of bytes) {
    code += CODE_ALPHABET[byte % CODE_ALPHABET.length]
  }
  return code
}

// Does this person hold a seat (the host, or a confirmed member)?
// Used by the serializer, the chat and check-in.
// IDs are compared as strings: two ObjectId objects are never === to each other.
export function hasSeat(event, userId) {
  if (!userId) return false
  const id = String(userId)
  if (String(event.hostId) === id) return true
  return event.members.some((member) => String(member.userId) === id && member.status === 'confirmed')
}
