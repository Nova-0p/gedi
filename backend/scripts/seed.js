// Fills the database with the frontend's demo data (run with: npm run seed).
//
// It reads the frontend's own mock files, so the demo data exists in one place only.
// WARNING: it deletes everything in the database first.

import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectDatabase, disconnectDatabase } from '../src/config/db.js'
import { User } from '../src/modules/users/user.model.js'
import { Event, makeCheckInCode } from '../src/modules/events/event.model.js'
import { Message } from '../src/modules/chat/message.model.js'
import { Review } from '../src/modules/reviews/review.model.js'
import { Notification } from '../src/modules/notifications/notification.model.js'
import { Report } from '../src/modules/reports/report.model.js'
import { USERS } from '../../src/data/users.js'
import { EVENTS } from '../../src/data/events.js'
import { MESSAGES } from '../../src/data/messages.js'
import { NOTIFICATIONS } from '../../src/data/notifications.js'
import { INTERESTS } from '../../src/data/categories.js'
import { PAST_PLANS, makeRatings } from './demo-history.js'

// Every seed account gets this password.
const SEED_PASSWORD = 'gedi1234'

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed a production database: seeding deletes all data.')
  process.exit(1)
}
if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing. Copy backend/.env.example to backend/.env and fill it in.')
  process.exit(1)
}

// The mock data uses IDs like 'u-kabir' and 'evt-bowling'. MongoDB uses ObjectIds.
// These maps remember which new ObjectId each mock ID became.
const userIds = new Map() // 'u-kabir' → ObjectId
const eventIds = new Map() // 'evt-bowling' → ObjectId

async function seed() {
  await connectDatabase(process.env.MONGODB_URI)
  console.log('Connected. Deleting the old data…')

  await Promise.all([
    User.deleteMany({}),
    Event.deleteMany({}),
    Message.deleteMany({}),
    Review.deleteMany({}),
    Notification.deleteMany({}),
    Report.deleteMany({}),
  ])

  await seedUsers()
  await seedEvents()
  await seedMessages()
  await seedNotifications()
  await seedHistory()

  console.log(`Done. Log in as any seed user (aditya, kabir, tara…) with the password "${SEED_PASSWORD}".`)
}

async function seedUsers() {
  // Hash once and reuse it: hashing is slow on purpose.
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10)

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
  console.log(`Created ${docs.length} users`)
}

async function seedEvents() {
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
  console.log(`Created ${docs.length} plans`)
}

async function seedMessages() {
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
  console.log(`Created ${docs.length} chat messages`)
}

// The mock bell belongs to the demo user Aditya. Its links use mock IDs
// ('/events/evt-run'), so we swap in the new ObjectIds.
async function seedNotifications() {
  const docs = NOTIFICATIONS.map((notification) => ({
    userId: userIds.get('u-aditya'),
    text: notification.text,
    link: notification.link.replace(/evt-[a-z-]+/, (mockId) => String(eventIds.get(mockId))),
    read: notification.read,
    createdAt: new Date(notification.createdAt),
  }))

  await Notification.insertMany(docs)
  console.log(`Created ${docs.length} notifications for aditya`)
}

// Older finished plans + the ratings from them, so profiles show a reputation.
async function seedHistory() {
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
  console.log(`Created ${events.length} past plans with ${reviews.length} ratings`)
}

try {
  await seed()
} catch (error) {
  console.error('Seeding failed:', error.message)
  process.exitCode = 1
} finally {
  await disconnectDatabase()
}
