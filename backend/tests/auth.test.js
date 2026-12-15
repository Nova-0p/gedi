import { describe, expect, test } from 'vitest'
import request from 'supertest'
import { app } from '../src/app.js'
import { User } from '../src/modules/users/user.model.js'
import { createPlan, signUp } from './helpers.js'

describe('accounts', () => {
  test('sign up, stay logged in, log out', async () => {
    const agent = await signUp('asha')
    expect(agent.user.handle).toBe('asha')

    const me = await agent.get('/api/auth/me')
    expect(me.status).toBe(200)
    expect(me.body.user.name).toBe('asha Test')

    const logout = await agent.post('/api/auth/logout')
    expect(logout.status).toBe(204)

    const afterLogout = await agent.get('/api/auth/me')
    expect(afterLogout.status).toBe(401)
  })

  test('a username can only be taken once', async () => {
    await signUp('asha')
    const second = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Another', username: 'ASHA', password: 'password123' })
    expect(second.status).toBe(409)
    expect(second.body.error.code).toBe('USERNAME_TAKEN')
  })

  test('a wrong password and an unknown user get the same answer', async () => {
    await signUp('asha')
    const wrongPassword = await request(app).post('/api/auth/login').send({ username: 'asha', password: 'nope-nope' })
    const unknownUser = await request(app).post('/api/auth/login').send({ username: 'nobody', password: 'nope-nope' })

    expect(wrongPassword.status).toBe(401)
    expect(unknownUser.status).toBe(401)
    expect(wrongPassword.body).toEqual(unknownUser.body)
  })

  test('/auth/me without a cookie is 401', async () => {
    const response = await request(app).get('/api/auth/me')
    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHENTICATED')
  })

  test('passwords are stored hashed, and no response contains the hash', async () => {
    const agent = await signUp('asha')
    const stored = await User.findOne({ username: 'asha' }).select('+passwordHash')
    expect(stored.passwordHash.startsWith('$2')).toBe(true)

    const plan = await createPlan(agent)
    const responses = [
      await agent.get('/api/auth/me'),
      await agent.post('/api/auth/login').send({ username: 'asha', password: 'password123' }),
      await agent.get(`/api/users/${agent.user.id}`),
      await agent.get(`/api/events/${plan.id}`),
      await agent.get('/api/events/mine'),
    ]
    for (const response of responses) {
      expect(JSON.stringify(response.body)).not.toContain('passwordHash')
      expect(JSON.stringify(response.body)).not.toContain('$2')
    }
  })

  test('profile edits ignore protected fields', async () => {
    const agent = await signUp('asha')
    const response = await agent
      .patch('/api/users/me')
      .send({ bio: 'Hello', username: 'hacker', passwordHash: 'x', interests: ['Running'] })

    expect(response.status).toBe(200)
    expect(response.body.user.bio).toBe('Hello')
    expect(response.body.user.handle).toBe('asha')

    const login = await request(app).post('/api/auth/login').send({ username: 'asha', password: 'password123' })
    expect(login.status).toBe(200)
  })

  test('errors use one shape', async () => {
    const unknown = await request(app).get('/api/nope')
    expect(unknown.status).toBe(404)
    expect(unknown.body.error.code).toBe('NOT_FOUND')

    const brokenJson = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad json')
    expect(brokenJson.status).toBe(400)
    expect(brokenJson.body.error.code).toBe('VALIDATION_ERROR')
  })
})
