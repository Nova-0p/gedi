import request from 'supertest'
import { app } from '../src/app.js'
import { Event } from '../src/modules/events/event.model.js'

// Signs up a new user and returns a supertest "agent": like a browser, it keeps
// the login cookie and sends it with every later request.
export async function signUp(username) {
  const agent = request.agent(app)
  const response = await agent
    .post('/api/auth/register')
    .send({ name: `${username} Test`, username, password: 'password123' })
  agent.user = response.body.user // so tests can read agent.user.id
  return agent
}

// Creates a plan through the API, starting tomorrow. `changes` overrides any field.
export async function createPlan(host, changes = {}) {
  const tomorrow = Date.now() + 24 * 60 * 60 * 1000
  const response = await host.post('/api/events').send({
    title: 'Test plan',
    category: 'coffee',
    description: 'A plan made by the tests.',
    startAt: new Date(tomorrow).toISOString(),
    endAt: new Date(tomorrow + 2 * 60 * 60 * 1000).toISOString(),
    venue: 'Test Café',
    area: 'Cyber Hub',
    coords: { lat: 28.495, lng: 77.089 },
    meetingNote: 'By the door.',
    capacity: 4,
    cost: 0,
    joinMode: 'instant',
    guestsAllowed: true,
    ...changes,
  })
  return response.body.event
}

// Moves a plan's times directly in the database. The API never allows a plan
// in the past, but the check-in and review tests need one.
export async function movePlan(eventId, startOffsetMs, endOffsetMs) {
  await Event.findByIdAndUpdate(eventId, {
    startAt: new Date(Date.now() + startOffsetMs),
    endAt: new Date(Date.now() + endOffsetMs),
  })
}
