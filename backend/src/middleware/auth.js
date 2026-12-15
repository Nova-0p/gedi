import mongoose from 'mongoose'
import { User } from '../modules/users/user.model.js'
import { COOKIE_NAME, readUserId } from '../modules/auth/token.js'
import { httpError } from '../utils/httpError.js'

// Finds the logged-in user from the login cookie, or returns null.
// We load the user from the database every time, so an account that no
// longer exists cannot keep using an old cookie.
async function findLoggedInUser(req) {
  const userId = readUserId(req.cookies?.[COOKIE_NAME])
  if (!userId || !mongoose.isValidObjectId(userId)) return null
  return User.findById(userId)
}

// For routes that need a login. Sets req.user, or answers 401.
export async function requireAuth(req, res, next) {
  const user = await findLoggedInUser(req)
  if (!user) {
    return next(httpError(401, 'UNAUTHENTICATED', 'Please log in first.'))
  }
  req.user = user
  next()
}

// For public routes that show more to logged-in people (Discover, a plan's page).
// Sets req.user when someone is logged in; otherwise simply carries on.
export async function optionalAuth(req, res, next) {
  const user = await findLoggedInUser(req)
  if (user) req.user = user
  next()
}
