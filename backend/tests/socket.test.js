import http from 'node:http'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import request from 'supertest'
import { io as connectSocket } from 'socket.io-client'
import { app } from '../src/app.js'
import { createSocketServer } from '../src/socket.js'
import { createPlan, signUp } from './helpers.js'

// Starts a real server on a free port, because sockets need one.
let server
let baseUrl

beforeAll(async () => {
  server = http.createServer(app)
  createSocketServer(server)
  await new Promise((resolve) => server.listen(0, resolve)) // port 0 = any free port
  baseUrl = `http://localhost:${server.address().port}`
})

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve))
})

// Logs in and returns the "gedi_token=…" cookie, to pass to the socket like a browser would.
async function loginCookie(username) {
  const response = await request(app).post('/api/auth/login').send({ username, password: 'password123' })
  return response.headers['set-cookie'][0].split(';')[0]
}

function openSocket(cookie) {
  return connectSocket(baseUrl, { extraHeaders: { cookie }, transports: ['websocket'], forceNew: true })
}

// Wraps "emit and wait for the reply" in a promise, so a test can await it.
function joinChat(socket, eventId) {
  return new Promise((resolve) => socket.emit('chat:join', eventId, resolve))
}

describe('live chat', () => {
  test('a member receives new messages live; a stranger cannot join the room', async () => {
    const host = await signUp('host')
    const member = await signUp('member')
    await signUp('stranger')
    const plan = await createPlan(host)
    await member.post(`/api/events/${plan.id}/join`)

    const memberSocket = openSocket(await loginCookie('member'))
    const strangerSocket = openSocket(await loginCookie('stranger'))

    expect(await joinChat(memberSocket, plan.id)).toEqual({ ok: true })
    expect(await joinChat(strangerSocket, plan.id)).toEqual({ ok: false })

    // Wait for the next 'message:new', then have the host send one over HTTP.
    const received = new Promise((resolve) => memberSocket.once('message:new', resolve))
    await host.post(`/api/events/${plan.id}/messages`).send({ body: 'See you at six' })

    const { eventId, message } = await received
    expect(eventId).toBe(plan.id)
    expect(message.body).toBe('See you at six')
    expect(message.senderId).toBe(host.user.id)

    memberSocket.close()
    strangerSocket.close()
  })

  test('a socket without a login cookie is refused', async () => {
    const socket = openSocket('gedi_token=not-a-real-token')
    const error = await new Promise((resolve) => socket.once('connect_error', resolve))
    expect(error.message).toBe('UNAUTHENTICATED')
    socket.close()
  })
})
