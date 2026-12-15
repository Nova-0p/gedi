import { afterAll, afterEach, beforeAll } from 'vitest'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { connectDatabase, disconnectDatabase } from '../src/config/db.js'

// The tests never touch Atlas. Each test file gets an empty MongoDB that lives
// in memory and is thrown away afterwards.

// config/env.js insists on these, so set them before any test imports the app.
process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-secret'
process.env.MONGODB_URI = 'set-below'

let mongoServer

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create()
  await connectDatabase(mongoServer.getUri())
})

// Start every test from an empty database, so tests cannot affect each other.
afterEach(async () => {
  const collections = Object.values(mongoose.connection.collections)
  await Promise.all(collections.map((collection) => collection.deleteMany({})))
})

afterAll(async () => {
  await disconnectDatabase()
  await mongoServer.stop()
})
