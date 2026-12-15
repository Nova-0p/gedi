import mongoose from 'mongoose'

// One person with an account.
// There is no email or phone number in v1, so the only private thing stored
// here is the password hash, and ordinary queries never load it.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },

    // Saved in lowercase, so "Aditya" and "aditya" are the same account.
    // `unique` creates a unique index: MongoDB itself refuses a second "aditya".
    // It is sent to the frontend as `handle`.
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },

    // `select: false` means User.find() leaves this field out unless we ask for
    // it with .select('+passwordHash'). Only the login code does that.
    passwordHash: { type: String, required: true, select: false },

    occupation: { type: String, default: '' },
    area: { type: String, default: '' },
    ageRange: { type: String, default: '' },
    bio: { type: String, default: '', maxlength: 300 },
    interests: { type: [String], default: [] },
  },
  // Adds `createdAt` and `updatedAt`, kept up to date by Mongoose.
  { timestamps: true },
)

export const User = mongoose.model('User', userSchema)
