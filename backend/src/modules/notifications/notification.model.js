import mongoose from 'mongoose'

// One line in someone's notification bell.
const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true },
  link: { type: String, default: '/dashboard' }, // where clicking it takes you
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
})

// Fast "my latest notifications, newest first".
notificationSchema.index({ userId: 1, createdAt: -1 })

export const Notification = mongoose.model('Notification', notificationSchema)

// The shape the bell already uses.
export function toNotificationResponse(notification) {
  return {
    id: String(notification._id),
    text: notification.text,
    link: notification.link,
    read: notification.read,
    createdAt: notification.createdAt,
  }
}
