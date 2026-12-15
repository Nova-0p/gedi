import mongoose from 'mongoose'

// Opens the connection to MongoDB. Every model (User, Event…) uses this one connection.
export async function connectDatabase(uri) {
  // Give up after 10 seconds instead of waiting forever when the database cannot be reached.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })

  // Make sure every index from our schemas exists before we answer requests.
  // The radius search ($geoNear) fails without its 2dsphere index, and the
  // unique index on `username` is what stops two people taking the same name.
  // createIndexes() only adds missing indexes; it never deletes any.
  for (const model of Object.values(mongoose.models)) {
    await model.createIndexes()
  }
}

export async function disconnectDatabase() {
  await mongoose.disconnect()
}
