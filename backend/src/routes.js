import { Router } from 'express'
import authRoutes from './modules/auth/auth.routes.js'
import userRoutes from './modules/users/user.routes.js'
import eventRoutes from './modules/events/event.routes.js'
import chatRoutes from './modules/chat/chat.routes.js'
import reviewRoutes from './modules/reviews/review.routes.js'
import notificationRoutes from './modules/notifications/notification.routes.js'
import reportRoutes from './modules/reports/report.routes.js'

// Collects every module's routes. app.js mounts this under /api.
// Each routes file writes out its full paths (like '/events/:eventId/join'),
// so you can search the code for any URL and find its route straight away.
const router = Router()

router.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})

router.use(authRoutes) // /auth/...
router.use(userRoutes) // /users/...
router.use(eventRoutes) // /events/... plans, joining, comments, check-in
router.use(chatRoutes) // /events/:eventId/messages
router.use(reviewRoutes) // /events/:eventId/reviews, /reviews/mine
router.use(notificationRoutes) // /notifications/...
router.use(reportRoutes) // /reports

export default router
