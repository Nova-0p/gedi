// A small admin tool for looking after the live database: see every plan and
// its chat, delete plans or messages, or clear the database.
//
// It runs ONLY on your own computer (npm run admin, then open http://localhost:4100).
// It is not part of the website: Render starts src/server.js, never this file.
//
// It reads MONGODB_URI from backend/admin.env, so it can point at the live
// Atlas database while backend/.env keeps pointing at your local one.

import path from 'node:path'
import express from 'express'
import mongoose from 'mongoose'
import { User } from '../../src/modules/users/user.model.js'
import { Event } from '../../src/modules/events/event.model.js'
import { Message } from '../../src/modules/chat/message.model.js'
import { Review } from '../../src/modules/reviews/review.model.js'
import { Notification } from '../../src/modules/notifications/notification.model.js'
import { Report } from '../../src/modules/reports/report.model.js'
import { resetDemoNow } from '../../src/demo/demoMode.js'

const PORT = 4100

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing. Put it in backend/admin.env.')
  process.exit(1)
}

const app = express()

// Safety: only answer requests addressed to this computer. This stops a
// website you visit from sneaking requests to the admin tool through a
// trick called "DNS rebinding".
app.use((req, res, next) => {
  const allowedHosts = [`localhost:${PORT}`, `127.0.0.1:${PORT}`]
  if (!allowedHosts.includes(req.headers.host)) {
    return res.status(403).send('Forbidden')
  }
  next()
})

// Every delete below uses the DELETE method (and the demo reset uses PUT).
// A browser will not let another website send those here (it would need
// permission that we never give), so only this tool's own page can use them.

// Stops a request early if the ID in the address is not a valid MongoDB ID.
function checkId(id) {
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error('That is not a valid ID.')
    error.status = 400
    throw error
  }
}

// GET /api/stats — how many of each thing there are.
app.get('/api/stats', async (req, res) => {
  const [users, events, messages] = await Promise.all([
    User.countDocuments(),
    Event.countDocuments(),
    Message.countDocuments(),
  ])
  res.json({ users, events, messages })
})

// GET /api/events — every plan, newest first, with its host and message count.
app.get('/api/events', async (req, res) => {
  const events = await Event.find()
    .sort({ createdAt: -1 })
    .populate('hostId', 'username name') // swap the host's ID for their username and name

  // Count the messages of every plan in one query: { eventId → count }.
  const counts = await Message.aggregate([{ $group: { _id: '$eventId', count: { $sum: 1 } } }])
  const messageCount = new Map(counts.map((row) => [String(row._id), row.count]))

  res.json(
    events.map((event) => ({
      id: String(event._id),
      title: event.title,
      status: event.status,
      startAt: event.startAt,
      // hostId is null if the host's account was deleted.
      host: event.hostId ? `@${event.hostId.username}` : '(deleted user)',
      members: event.members.filter((member) => member.status === 'confirmed').length,
      messages: messageCount.get(String(event._id)) || 0,
    })),
  )
})

// GET /api/events/:id/messages — one plan's chat, oldest first.
app.get('/api/events/:id/messages', async (req, res) => {
  checkId(req.params.id)
  const messages = await Message.find({ eventId: req.params.id })
    .sort({ createdAt: 1 })
    .populate('senderId', 'username')

  res.json(
    messages.map((message) => ({
      id: String(message._id),
      sender: message.senderId ? `@${message.senderId.username}` : '(deleted user)',
      body: message.body,
      sentAt: message.createdAt,
    })),
  )
})

// DELETE /api/events/:id — a plan, plus everything that belongs to it.
// (Its comments and members live inside the plan, so they go with it.)
app.delete('/api/events/:id', async (req, res) => {
  const id = req.params.id
  checkId(id)
  await Promise.all([
    Event.deleteOne({ _id: id }),
    Message.deleteMany({ eventId: id }),
    Review.deleteMany({ eventId: id }),
    Notification.deleteMany({ link: `/events/${id}` }), // notifications store a link, not an eventId
    Report.deleteMany({ $or: [{ targetId: id }, { eventId: id }] }),
  ])
  res.json({ ok: true })
})

// DELETE /api/events/:id/messages — one plan's whole chat (the plan stays).
app.delete('/api/events/:id/messages', async (req, res) => {
  checkId(req.params.id)
  const result = await Message.deleteMany({ eventId: req.params.id })
  res.json({ deleted: result.deletedCount })
})

// DELETE /api/messages/:id — one chat message.
app.delete('/api/messages/:id', async (req, res) => {
  checkId(req.params.id)
  await Message.deleteOne({ _id: req.params.id })
  res.json({ ok: true })
})

// DELETE /api/database?keepUsers=true — clear the database.
// keepUsers=true removes plans and everything about them but keeps the accounts.
// Without it, the accounts go too. deleteMany keeps the indexes, so the
// website goes on working with the empty database.
app.delete('/api/database', async (req, res) => {
  const keepUsers = req.query.keepUsers === 'true'
  const models = [Event, Message, Review, Notification, Report]
  if (!keepUsers) models.push(User)

  await Promise.all(models.map((model) => model.deleteMany({})))
  res.json({ ok: true })
})

// PUT /api/demo-data — replace everything with fresh demo data, right now.
// (The same reset the live site does once a day in demo mode.)
app.put('/api/demo-data', async (req, res) => {
  await resetDemoNow()
  res.json({ ok: true })
})

// The page itself.
app.get('/', (req, res) => {
  res.sendFile(path.join(import.meta.dirname, 'admin.html'))
})

// Any error above ends up here, as a JSON message the page can show.
app.use((error, req, res, next) => {
  if (!error.status) console.error(error) // only print real crashes, not bad IDs
  res.status(error.status || 500).json({ message: error.message })
})

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
} catch (error) {
  console.error('Could not connect to MongoDB. Check MONGODB_URI in backend/admin.env.')
  console.error(`Reason: ${error.message}`)
  process.exit(1)
}

// '127.0.0.1' means only this computer can open it, not others on your Wi-Fi.
app.listen(PORT, '127.0.0.1', () => {
  console.log(`Connected to database "${mongoose.connection.name}"`)
  console.log(`Admin tool: http://localhost:${PORT}`)
})
