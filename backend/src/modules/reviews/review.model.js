import mongoose from 'mongoose'

const { ObjectId } = mongoose.Schema.Types

// One person's anonymous rating of another person, after a plan.
// `reviewerId` and `note` are never sent to anyone: people only ever see totals.
const reviewSchema = new mongoose.Schema({
  eventId: { type: ObjectId, ref: 'Event', required: true },
  reviewerId: { type: ObjectId, ref: 'User', required: true },
  revieweeId: { type: ObjectId, ref: 'User', required: true },
  overall: { type: Number, required: true, min: 1, max: 5 },
  reliability: { type: Number, min: 1, max: 5 },
  respect: { type: Number, min: 1, max: 5 },
  tags: { type: [String], default: [] },
  note: { type: String, default: '' }, // kept for safety investigations only
  // true once both people have rated each other ("hidden until they rate you too")
  revealed: { type: Boolean, default: false },
  // Copied from the plan, so the "counts after 7 days" rule needs no extra lookup.
  eventEndAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now },
})

// One review per person, per person rated, per plan.
reviewSchema.index({ eventId: 1, reviewerId: 1, revieweeId: 1 }, { unique: true })
// Fast "all reviews about this person" for reputation.
reviewSchema.index({ revieweeId: 1 })

export const Review = mongoose.model('Review', reviewSchema)
