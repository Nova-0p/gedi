import { describe, expect, test } from 'vitest'
import { Event } from '../src/modules/events/event.model.js'
import { createPlan, movePlan, signUp } from './helpers.js'

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

describe('group chat', () => {
  test('only people with a seat can read or send', async () => {
    const host = await signUp('host')
    const member = await signUp('member')
    const stranger = await signUp('stranger')
    const plan = await createPlan(host)
    await member.post(`/api/events/${plan.id}/join`)

    const sent = await member.post(`/api/events/${plan.id}/messages`).send({ body: 'Hello!' })
    expect(sent.status).toBe(201)

    const history = await host.get(`/api/events/${plan.id}/messages`)
    expect(history.body.messages.map((message) => message.body)).toEqual(['Hello!'])

    const strangerRead = await stranger.get(`/api/events/${plan.id}/messages`)
    expect(strangerRead.status).toBe(403)
    const strangerSend = await stranger.post(`/api/events/${plan.id}/messages`).send({ body: 'Hi' })
    expect(strangerSend.status).toBe(403)
  })

  test('a cancelled plan’s chat is read-only', async () => {
    const host = await signUp('host')
    const plan = await createPlan(host)
    await host.post(`/api/events/${plan.id}/cancel`)

    expect((await host.get(`/api/events/${plan.id}/messages`)).status).toBe(200)
    const send = await host.post(`/api/events/${plan.id}/messages`).send({ body: 'Hi' })
    expect(send.status).toBe(403)
    expect(send.body.error.code).toBe('CHAT_READ_ONLY')
  })
})

describe('check-in and reviews', () => {
  test('check-in needs the right code while the plan is live, and checks in the host too', async () => {
    const host = await signUp('host')
    const member = await signUp('member')
    const plan = await createPlan(host)
    await member.post(`/api/events/${plan.id}/join`)
    const code = (await Event.findById(plan.id)).checkInCode

    const tooEarly = await member.post(`/api/events/${plan.id}/check-in`).send({ code })
    expect(tooEarly.body.error.code).toBe('CHECK_IN_CLOSED')

    await movePlan(plan.id, -HOUR_MS, HOUR_MS) // happening right now

    const wrong = await member.post(`/api/events/${plan.id}/check-in`).send({ code: 'WRONG1' })
    expect(wrong.status).toBe(400)
    expect(wrong.body.error.code).toBe('WRONG_CODE')

    const right = await member.post(`/api/events/${plan.id}/check-in`).send({ code: code.toLowerCase() })
    expect(right.status).toBe(200)
    expect(right.body.event.checkedIn.sort()).toEqual([host.user.id, member.user.id].sort())
  })

  // A plan that ended an hour ago, where host and alice checked in and bob did not.
  async function finishedPlan() {
    const host = await signUp('host')
    const alice = await signUp('alice')
    const bob = await signUp('bob')
    const plan = await createPlan(host)
    await alice.post(`/api/events/${plan.id}/join`)
    await bob.post(`/api/events/${plan.id}/join`)
    await Event.findByIdAndUpdate(plan.id, { checkedIn: [host.user.id, alice.user.id] })
    await movePlan(plan.id, -3 * HOUR_MS, -HOUR_MS)
    return { host, alice, bob, plan }
  }

  test('review rules: not checked in, rating a no-show, and rating twice', async () => {
    const { host, alice, bob, plan } = await finishedPlan()
    const url = `/api/events/${plan.id}/reviews`

    const fromNoShow = await bob.post(url).send({ reviews: [{ revieweeId: host.user.id, overall: 5 }] })
    expect(fromNoShow.status).toBe(403)
    expect(fromNoShow.body.error.code).toBe('NOT_CHECKED_IN')

    const ofNoShow = await alice.post(url).send({ reviews: [{ revieweeId: bob.user.id, overall: 1 }] })
    expect(ofNoShow.status).toBe(400)

    const first = await alice.post(url).send({ reviews: [{ revieweeId: host.user.id, overall: 5 }] })
    expect(first.status).toBe(201)

    const again = await alice.post(url).send({ reviews: [{ revieweeId: host.user.id, overall: 4 }] })
    expect(again.status).toBe(409)
    expect(again.body.error.code).toBe('ALREADY_REVIEWED')
  })

  test('ratings stay hidden until both people have rated, and reviewers are never revealed', async () => {
    const { host, alice, plan } = await finishedPlan()
    const url = `/api/events/${plan.id}/reviews`

    await alice
      .post(url)
      .send({ reviews: [{ revieweeId: host.user.id, overall: 4, tags: ['Great host'], note: 'secret note' }] })

    const hidden = await alice.get(`/api/users/${host.user.id}`)
    expect(hidden.body.user.reputation.count).toBe(0)

    await host.post(url).send({ reviews: [{ revieweeId: alice.user.id, overall: 5 }] })

    const shown = await alice.get(`/api/users/${host.user.id}`)
    expect(shown.body.user.reputation).toEqual({ average: 4, count: 1, tags: ['Great host'] })

    const everything = JSON.stringify([shown.body, (await host.get(`/api/events/${plan.id}`)).body])
    expect(everything).not.toContain('reviewerId')
    expect(everything).not.toContain('secret note')
  })

  test('ratings close 7 days after the plan', async () => {
    const { host, alice, plan } = await finishedPlan()
    await movePlan(plan.id, -8 * DAY_MS, -8 * DAY_MS + HOUR_MS)

    const late = await alice.post(`/api/events/${plan.id}/reviews`).send({ reviews: [{ revieweeId: host.user.id, overall: 5 }] })
    expect(late.status).toBe(409)
    expect(late.body.error.code).toBe('REVIEW_WINDOW_CLOSED')
  })
})

describe('notifications', () => {
  test('the host hears about a join request, and only they do', async () => {
    const host = await signUp('host')
    const asker = await signUp('asker')
    const plan = await createPlan(host, { joinMode: 'approval', title: 'Quiz night' })
    await asker.post(`/api/events/${plan.id}/join`)

    const hostBell = await host.get('/api/notifications')
    expect(hostBell.body.notifications.map((item) => item.text)).toEqual(['asker asked to join Quiz night.'])

    const askerBell = await asker.get('/api/notifications')
    expect(askerBell.body.notifications).toHaveLength(0)

    expect((await host.patch('/api/notifications/read-all')).status).toBe(204)
    const afterRead = await host.get('/api/notifications')
    expect(afterRead.body.notifications[0].read).toBe(true)
  })
})
