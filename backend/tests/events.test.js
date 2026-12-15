import { describe, expect, test } from 'vitest'
import request from 'supertest'
import { app } from '../src/app.js'
import { Event } from '../src/modules/events/event.model.js'
import { createPlan, signUp } from './helpers.js'

describe('plans and joining', () => {
  test('creating a plan checks its input', async () => {
    const host = await signUp('host')
    const good = await createPlan(host)
    // A valid plan, except for one field each time.
    const { id, hostId, ...validFields } = good
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

    const past = await host.post('/api/events').send({ ...validFields, startAt: yesterday })
    expect(past.status).toBe(400)

    const tooBig = await host.post('/api/events').send({ ...validFields, capacity: 20 })
    expect(tooBig.status).toBe(400)
    expect(tooBig.body.error.code).toBe('VALIDATION_ERROR')

    const noVenue = await host.post('/api/events').send({ ...validFields, venue: '' })
    expect(noVenue.status).toBe(400)

    const notLoggedIn = await request(app).post('/api/events').send(validFields)
    expect(notLoggedIn.status).toBe(401)
  })

  test('meetingNote and checkInCode are hidden from people who should not see them', async () => {
    const host = await signUp('host')
    const guest = await signUp('guest')
    const plan = await createPlan(host)

    const visitor = await request(app).get(`/api/events/${plan.id}`)
    expect(visitor.body.event.meetingNote).toBeNull()
    expect(visitor.body.event.checkInCode).toBeUndefined()

    const stranger = await guest.get(`/api/events/${plan.id}`)
    expect(stranger.body.event.meetingNote).toBeNull()

    const asHost = await host.get(`/api/events/${plan.id}`)
    expect(asHost.body.event.meetingNote).toBe('By the door.')
    expect(asHost.body.event.checkInCode).toMatch(/^[A-Z2-9]{6}$/)

    // A visitor learns the host and how many questions there are, but not who is going
    // or what was asked.
    await guest.post(`/api/events/${plan.id}/comments`).send({ body: 'Parking?' })
    const visitorAgain = await request(app).get(`/api/events/${plan.id}`)
    expect(visitorAgain.body.event.commentCount).toBe(1)
    expect(visitorAgain.body.event.comments).toEqual([])
    expect(visitorAgain.body.people.map((person) => person.id)).toEqual([host.user.id])

    // A confirmed member sees the note, but never the code.
    const joined = await guest.post(`/api/events/${plan.id}/join`)
    expect(joined.body.event.meetingNote).toBe('By the door.')
    expect(joined.body.event.checkInCode).toBeUndefined()
  })

  test('only the host can cancel', async () => {
    const host = await signUp('host')
    const other = await signUp('other')
    const plan = await createPlan(host)

    const byOther = await other.post(`/api/events/${plan.id}/cancel`)
    expect(byOther.status).toBe(403)

    const byHost = await host.post(`/api/events/${plan.id}/cancel`)
    expect(byHost.status).toBe(200)
    expect(byHost.body.event.status).toBe('cancelled')
  })

  test('RACE: two people grab the last seat at the same moment, only one gets it', async () => {
    const host = await signUp('host')
    const first = await signUp('first')
    const second = await signUp('second')
    const plan = await createPlan(host, { capacity: 2 }) // the host + one seat

    const [a, b] = await Promise.all([
      first.post(`/api/events/${plan.id}/join`),
      second.post(`/api/events/${plan.id}/join`),
    ])

    const statuses = [a.status, b.status].sort()
    expect(statuses).toEqual([200, 409])

    const saved = await Event.findById(plan.id)
    expect(saved.seatsTaken).toBe(saved.capacity)
    expect(saved.members).toHaveLength(1)
  })

  test('approval plans: request, approve, and approving when full is refused', async () => {
    const host = await signUp('host')
    const first = await signUp('first')
    const second = await signUp('second')
    const plan = await createPlan(host, { capacity: 2, joinMode: 'approval' })

    // A request does not hold a seat, so two people can ask.
    const ask1 = await first.post(`/api/events/${plan.id}/join`)
    expect(ask1.body.event.members[0].status).toBe('pending')
    await second.post(`/api/events/${plan.id}/join`)

    // Only the host can answer.
    const notHost = await second.patch(`/api/events/${plan.id}/requests/${first.user.id}`).send({ accept: true })
    expect(notHost.status).toBe(403)

    const approve1 = await host.patch(`/api/events/${plan.id}/requests/${first.user.id}`).send({ accept: true })
    expect(approve1.status).toBe(200)

    const approve2 = await host.patch(`/api/events/${plan.id}/requests/${second.user.id}`).send({ accept: true })
    expect(approve2.status).toBe(409)
    expect(approve2.body.error.code).toBe('EVENT_FULL')
  })

  test('joining twice is refused, and leaving with an approved +1 frees two seats', async () => {
    const host = await signUp('host')
    const member = await signUp('member')
    const plan = await createPlan(host, { capacity: 4 })

    await member.post(`/api/events/${plan.id}/join`)
    const twice = await member.post(`/api/events/${plan.id}/join`)
    expect(twice.status).toBe(409)
    expect(twice.body.error.code).toBe('ALREADY_JOINED')

    const asked = await member.post(`/api/events/${plan.id}/guest-requests`).send({ note: 'My cousin' })
    const requestId = asked.body.event.guestRequests[0].id
    await host.patch(`/api/events/${plan.id}/guest-requests/${requestId}`).send({ accept: true })
    expect((await Event.findById(plan.id)).seatsTaken).toBe(3) // host + member + guest

    const left = await member.post(`/api/events/${plan.id}/leave`)
    expect(left.status).toBe(200)
    expect((await Event.findById(plan.id)).seatsTaken).toBe(1) // just the host again
  })

  test('the radius search finds nearby plans and leaves out far and cancelled ones', async () => {
    const host = await signUp('host')
    const near = await createPlan(host, { title: 'Near plan' })
    await createPlan(host, { title: 'Far plan', coords: { lat: 19.07, lng: 72.87 } }) // Mumbai
    const cancelled = await createPlan(host, { title: 'Cancelled plan' })
    await host.post(`/api/events/${cancelled.id}/cancel`)

    const response = await request(app).get('/api/events/nearby?lat=28.495&lng=77.089&radiusKm=5')
    expect(response.status).toBe(200)
    expect(response.body.events.map((event) => event.id)).toEqual([near.id])
    expect(response.body.events[0].distance).toBe(0)

    const badLat = await request(app).get('/api/events/nearby?lat=200&lng=77')
    expect(badLat.status).toBe(400)
  })

  test('comments: replies stay one level deep, and only the author can delete', async () => {
    const host = await signUp('host')
    const other = await signUp('other')
    const plan = await createPlan(host)

    const question = await other.post(`/api/events/${plan.id}/comments`).send({ body: 'Parking?' })
    expect(question.status).toBe(201)
    const questionId = question.body.event.comments[0].id

    const reply = await host.post(`/api/events/${plan.id}/comments`).send({ body: 'Metro.', parentId: questionId })
    const replyId = reply.body.event.comments[1].id

    const replyToReply = await other.post(`/api/events/${plan.id}/comments`).send({ body: 'Ok', parentId: replyId })
    expect(replyToReply.status).toBe(400)

    const notMine = await host.delete(`/api/events/${plan.id}/comments/${questionId}`)
    expect(notMine.status).toBe(403)

    const mine = await other.delete(`/api/events/${plan.id}/comments/${questionId}`)
    expect(mine.body.event.comments).toHaveLength(0) // the reply went with it
  })
})
