import jwt from 'jsonwebtoken'
import { env } from '../../config/env.js'

// How login works in Gedi:
// 1. On login the server signs a token (a JWT) that says "this is user X".
//    Signing means nobody can change the token without the server noticing.
// 2. The token goes in a cookie. The browser sends that cookie with every
//    request automatically, so the frontend never handles the token itself.
// 3. On every request, middleware/auth.js reads the cookie and checks the signature.

export const COOKIE_NAME = 'gedi_token'
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

// The cookie settings, shared by "set" and "clear" (a browser only removes
// a cookie when the clearing settings match the ones it was set with).
function cookieOptions() {
  return {
    httpOnly: true, // page JavaScript cannot read it, so a script injected into the page cannot steal it
    sameSite: 'lax', // not sent on POSTs from other websites (CSRF protection)
    secure: env.NODE_ENV === 'production', // HTTPS only, in production
    path: '/',
  }
}

export function setAuthCookie(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, env.JWT_SECRET, { expiresIn: '7d' })
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: SEVEN_DAYS_MS })
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions())
}

// Returns the user ID inside a valid token, or null
// (no token, a token someone tampered with, or an expired one).
export function readUserId(token) {
  if (!token) return null
  try {
    return jwt.verify(token, env.JWT_SECRET).sub
  } catch {
    return null
  }
}
