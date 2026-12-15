import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'
import { httpError } from '../utils/httpError.js'

// Builds a middleware that allows at most `limit` requests per `minutes`.
//
//   limitRequests({ minutes: 15, limit: 20 })                 counted per IP address
//   limitRequests({ minutes: 1, limit: 30, perUser: true })   counted per logged-in user
//
// perUser needs requireAuth to run first, so that req.user exists.
export function limitRequests({ minutes, limit, perUser = false }) {
  return rateLimit({
    windowMs: minutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-8', // tell the client how many tries are left
    legacyHeaders: false,
    // Count per person instead of per IP address. Without this option the
    // library counts per IP address (its default).
    keyGenerator: perUser ? (req) => String(req.user._id) : undefined,
    // The automated tests send hundreds of requests in a few seconds from one address.
    skip: () => env.NODE_ENV === 'test',
    // Answer in our usual error shape instead of the library's plain text.
    handler: (req, res, next) => {
      next(httpError(429, 'TOO_MANY_REQUESTS', 'Too many attempts. Please wait a few minutes and try again.'))
    },
  })
}
