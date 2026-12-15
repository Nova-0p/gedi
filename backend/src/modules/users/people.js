import mongoose from 'mongoose'
import { User } from './user.model.js'
import { Event } from '../events/event.model.js'
import { getReputations } from '../reviews/reputation.js'

// Turns users from the database into what the frontend shows.
// Only the fields listed here are ever sent: never passwordHash.

// A full public profile, for the profile page and for "who am I".
// `attended`, `hosted`, `joined` and `reputation` are calculated, not stored.
export async function buildProfile(user) {
  const now = new Date()

  const [hosted, attended, reputations] = await Promise.all([
    // Plans they host that were not cancelled.
    Event.countDocuments({ hostId: user._id, status: { $ne: 'cancelled' } }),
    // Plans that are over where they actually checked in.
    Event.countDocuments({ checkedIn: user._id, endAt: { $lt: now } }),
    getReputations([user._id]),
  ])

  return {
    id: String(user._id),
    name: user.name,
    handle: user.username,
    occupation: user.occupation,
    area: user.area,
    ageRange: user.ageRange,
    bio: user.bio,
    interests: user.interests,
    joined: formatJoined(user.createdAt),
    attended,
    hosted,
    reputation: reputations.get(String(user._id)),
  }
}

// Short public summaries of many people at once: { id, name, handle, occupation, hosted, reputation }.
// Plans and plan lists send these in `people`, so the frontend can show names and avatars.
// It makes three queries in total, however many people there are,
// instead of three queries per person.
export async function getPeople(userIds) {
  const uniqueIds = [...new Set(userIds.map(String))]
  if (uniqueIds.length === 0) return []

  const objectIds = uniqueIds.map((id) => new mongoose.Types.ObjectId(id))

  const [users, hostedCounts, reputations] = await Promise.all([
    User.find({ _id: { $in: objectIds } }),
    countHostedPlans(objectIds),
    getReputations(objectIds),
  ])

  return users.map((user) => ({
    id: String(user._id),
    name: user.name,
    handle: user.username,
    occupation: user.occupation,
    hosted: hostedCounts.get(String(user._id)) || 0,
    reputation: reputations.get(String(user._id)),
  }))
}

// How many plans each person hosts (not counting cancelled ones).
// Returns a Map: userId (as a string) → number.
async function countHostedPlans(objectIds) {
  const rows = await Event.aggregate([
    { $match: { hostId: { $in: objectIds }, status: { $ne: 'cancelled' } } },
    { $group: { _id: '$hostId', count: { $sum: 1 } } },
  ])
  const counts = new Map()
  for (const row of rows) {
    counts.set(String(row._id), row.count)
  }
  return counts
}

// "Aug 2026"
function formatJoined(date) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}
