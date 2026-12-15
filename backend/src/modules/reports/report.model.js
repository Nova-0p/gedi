import mongoose from 'mongoose'

const { ObjectId } = mongoose.Schema.Types

// Someone flagged a person, a plan or a comment. There is no moderator screen
// in v1: reports are read in MongoDB Compass.
const reportSchema = new mongoose.Schema({
  reporterId: { type: ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['user', 'event', 'comment'], required: true },
  targetId: { type: ObjectId, required: true },
  eventId: { type: ObjectId, ref: 'Event' }, // for comments: which plan the comment is on
  createdAt: { type: Date, default: Date.now },
})

export const Report = mongoose.model('Report', reportSchema)
