import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { Notification, toNotificationResponse } from './notification.model.js'

const router = Router()

// Both routes only ever touch { userId: req.user._id }: you can only see
// and change your own notifications.

// GET /api/notifications — your latest 50, newest first.
router.get('/notifications', requireAuth, async (req, res) => {
  const notifications = await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50)
  res.json({ notifications: notifications.map(toNotificationResponse) })
})

// PATCH /api/notifications/read-all — mark all of yours as read.
router.patch('/notifications/read-all', requireAuth, async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, read: false }, { $set: { read: true } })
  res.status(204).end()
})

export default router
