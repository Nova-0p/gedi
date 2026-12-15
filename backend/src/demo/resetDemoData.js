// Replaces everything in the database with the demo data: the frontend's mock
// users, plans, chats and notifications, plus a few finished plans with ratings.
//
// Used by:
//   - scripts/seed.js        (npm run seed, by hand)
//   - demoMode.js            (the live site resets itself while DEMO_MODE=true)
//   - the local admin tool   ("Reset demo data" button)
//
// WARNING: it deletes everything in the database first.

import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { User } from '../modules/users/user.model.js'
import { Event, makeCheckInCode } from '../modules/events/event.model.js'
import { Message } from '../modules/chat/message.model.js'
import { Review } from '../modules/reviews/review.model.js'
import { Notification } from '../modules/notifications/notification.model.js'
import { Report } from '../modules/reports/report.model.js'
import { USERS } from '../../../src/data/users.js'
import { INTERESTS } from '../../../src/data/categories.js'

// Every demo account gets this password.
export const DEMO_PASSWORD = 'gedi1234'

// The mock plans' dates are worked out when their file is first loaded
// ("tomorrow at 1 pm" becomes a fixed date at that moment). A server that has
// been running for days would keep those old dates. So we load these files
// again on every reset: the "?fresh=…" on the end makes Node treat each load
// as a new file, which runs it again and gives dates from right now.
async function loadFreshMockData() {
  const fresh = `?fresh=${Date.now()}`
  const { EVENTS } = await import(`../../../src/data/events.js${fresh}`)
  const { MESSAGES } = await import(`../../../src/data/messages.js${fresh}`)
  const { NOTIFICATIONS } = await import(`../../../src/data/notifications.js${fresh}`)
  const { PAST_PLANS, makeRatings } = await import(`./demoHistory.js${fresh}`)
  return { EVENTS, MESSAGES, NOTIFICATIONS, PAST_PLANS, makeRatings }
}

export async function resetDemoData() {
  const mock = await loadFreshMockData()

  // The mock data uses IDs like 'u-kabir' and 'evt-bowling'. MongoDB uses ObjectIds.
  // These maps remember which new ObjectId each mock ID became.
  const userIds = new Map() // 'u-kabir' → ObjectId
  const eventIds = new Map() // 'evt-bowling' → ObjectId

  await Promise.all([
    User.deleteMany({}),
    Event.deleteMany({}),
    Message.deleteMany({}),
    Review.deleteMany({}),
    Notification.deleteMany({}),
    Report.deleteMany({}),
  ])

  const users = await seedUsers(userIds)
  const plans = await seedEvents(mock.EVENTS, userIds, eventIds)
  const messages = await seedMessages(mock.MESSAGES, userIds, eventIds)
  await seedNotifications(mock.NOTIFICATIONS, userIds, eventIds)
  await seedHistory(mock.PAST_PLANS, mock.makeRatings, userIds)

  return { users, plans, messages }
}

async function seedUsers(userIds) {
  // Hash once and reuse it: hashing is slow on purpose.
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)

  const docs = USERS.map((user) => {
    const _id = new mongoose.Types.ObjectId()
    userIds.set(user.id, _id)
    return {
      _id,
      name: user.name,
      username: user.handle,
      passwordHash,
      occupation: user.occupation,
      area: user.area,
      ageRange: user.ageRange,
      bio: user.bio,
      // Keep only interests from the official list. (The mock data has a few
      // extra ones, which the profile editor would refuse to save.)
      interests: user.interests.filter((interest) => INTERESTS.includes(interest)),
      // "Aug 2026" → 15 Aug 2026, so profiles show the same "on gedi since" month.
      // (The 15th, so time zones can never push it into the month before.)
      createdAt: new Date(`15 ${user.joined}`),
    }
    // attended, hosted, verified and reputation are not copied:
    // they are calculated from real data, or not part of v1.
  })

  await User.insertMany(docs)
  return docs.length
}

async function seedEvents(EVENTS, userIds, eventIds) {
  const now = new Date()

  const docs = EVENTS.map((mock) => {
    const _id = new mongoose.Types.ObjectId()
    eventIds.set(mock.id, _id)

    // Comments: give each a new ObjectId first, so replies can point at their parent.
    const commentIds = new Map()
    for (const comment of mock.comments) {
      commentIds.set(comment.id, new mongoose.Types.ObjectId())
    }
    const comments = mock.comments.map((comment) => ({
      _id: commentIds.get(comment.id),
      authorId: userIds.get(comment.authorId),
      body: comment.body,
      parentId: comment.parentId ? commentIds.get(comment.parentId) : null,
      createdAt: new Date(comment.createdAt),
    }))

    const members = mock.members.map((member) => ({
      userId: userIds.get(member.userId),
      status: member.status,
      guests: member.guests,
    }))

    // The same count as the frontend's seatsTaken():
    // the host + every confirmed member + their guests.
    const confirmed = mock.members.filter((member) => member.status === 'confirmed')
    let seatsTaken = 1
    for (const member of confirmed) {
      seatsTaken += 1 + member.guests
    }

    // Who checked in. For plans that are already over and have no check-ins in
    // the mock data, mark the host and every confirmed member as checked in,
    // so the review flow can be tried straight away.
    let checkedIn = mock.checkedIn.map((id) => userIds.get(id))
    const hasEnded = new Date(mock.endAt) < now
    if (hasEnded && checkedIn.length === 0) {
      checkedIn = [mock.hostId, ...confirmed.map((member) => member.userId)].map((id) => userIds.get(id))
    }

    return {
      _id,
      hostId: userIds.get(mock.hostId),
      title: mock.title,
      category: mock.category,
      art: mock.art,
      description: mock.description,
      guidelines: mock.guidelines,
      startAt: new Date(mock.startAt),
      endAt: new Date(mock.endAt),
      venue: mock.venue,
      area: mock.area,
      location: { type: 'Point', coordinates: [mock.coords.lng, mock.coords.lat] }, // longitude first
      meetingNote: mock.meetingNote,
      capacity: mock.capacity,
      seatsTaken,
      joinMode: mock.joinMode,
      guestsAllowed: mock.guestsAllowed,
      cost: mock.cost,
      status: mock.status,
      members,
      guestRequests: mock.guestRequests.map((request) => ({
        userId: userIds.get(request.userId),
        count: request.count,
        note: request.note,
        status: request.status,
      })),
      comments,
      checkInCode: mock.checkInCode || makeCheckInCode(),
      checkedIn,
    }
  })

  await Event.insertMany(docs)
  return docs.length
}

async function seedMessages(MESSAGES, userIds, eventIds) {
  const docs = []
  for (const [conversationId, messages] of Object.entries(MESSAGES)) {
    // Only group chats ('evt-…'). Direct messages ('dm-…') are not part of v1.
    if (!conversationId.startsWith('evt-')) continue

    for (const message of messages) {
      docs.push({
        eventId: eventIds.get(conversationId),
        senderId: userIds.get(message.senderId),
        body: message.body,
        createdAt: new Date(message.sentAt),
      })
    }
  }

  await Message.insertMany(docs)
  return docs.length
}

// The mock bell belongs to the demo user Aditya. Its links use mock IDs
// ('/events/evt-run'), so we swap in the new ObjectIds.
async function seedNotifications(NOTIFICATIONS, userIds, eventIds) {
  const docs = NOTIFICATIONS.map((notification) => ({
    userId: userIds.get('u-aditya'),
    text: notification.text,
    link: notification.link.replace(/evt-[a-z-]+/, (mockId) => String(eventIds.get(mockId))),
    read: notification.read,
    createdAt: new Date(notification.createdAt),
  }))

  await Notification.insertMany(docs)
}

// Older finished plans + the ratings from them, so profiles show a reputation.
async function seedHistory(PAST_PLANS, makeRatings, userIds) {
  const events = []
  const reviews = []

  for (const plan of PAST_PLANS) {
    const eventId = new mongoose.Types.ObjectId()
    const everyone = [plan.hostId, ...plan.people]

    events.push({
      _id: eventId,
      hostId: userIds.get(plan.hostId),
      title: plan.title,
      category: plan.category,
      description: plan.description,
      startAt: plan.startAt,
      endAt: plan.endAt,
      venue: plan.venue,
      area: plan.area,
      location: { type: 'Point', coordinates: [plan.coords.lng, plan.coords.lat] }, // longitude first
      capacity: plan.capacity,
      seatsTaken: everyone.length,
      joinMode: 'instant',
      cost: plan.cost,
      members: plan.people.map((id) => ({ userId: userIds.get(id), status: 'confirmed', guests: 0 })),
      checkedIn: everyone.map((id) => userIds.get(id)), // everybody showed up
    })

    for (const rating of makeRatings(plan)) {
      reviews.push({
        ...rating,
        eventId,
        reviewerId: userIds.get(rating.reviewerId),
        revieweeId: userIds.get(rating.revieweeId),
        revealed: true, // both sides rated each other
        eventEndAt: plan.endAt,
        createdAt: new Date(plan.endAt.getTime() + 60 * 60 * 1000), // an hour after the plan
      })
    }
  }

  await Event.insertMany(events)
  await Review.insertMany(reviews)
}
