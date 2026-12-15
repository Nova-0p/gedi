import mongoose from 'mongoose'

const { ObjectId } = mongoose.Schema.Types

// One message in a plan's group chat. Messages keep growing, so unlike
// comments they get their own collection instead of living inside the plan.
const messageSchema = new mongoose.Schema({
  eventId: { type: ObjectId, ref: 'Event', required: true },
  senderId: { type: ObjectId, ref: 'User', required: true },
  body: { type: String, required: true, maxlength: 1000 },
  createdAt: { type: Date, default: Date.now },
})

// Fast "this plan's messages in order".
messageSchema.index({ eventId: 1, createdAt: 1 })

export const Message = mongoose.model('Message', messageSchema)

// The shape ChatThread already uses: { id, senderId, body, sentAt }.
export function toMessageResponse(message) {
  return {
    id: String(message._id),
    senderId: String(message.senderId),
    body: message.body,
    sentAt: message.createdAt,
  }
}
