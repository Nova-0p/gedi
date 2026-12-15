import bcrypt from 'bcryptjs'
import { User } from '../users/user.model.js'
import { buildProfile } from '../users/people.js'
import { clearAuthCookie, setAuthCookie } from './token.js'
import { httpError } from '../../utils/httpError.js'

// How much work bcrypt does per hash. 10 is a common choice: fast enough for
// a login, slow enough to make guessing millions of passwords expensive.
const HASH_ROUNDS = 10

// A hash of a random password, compared against when the username does not exist.
// That way a login for an unknown username takes as long as a real one, so
// nobody can find out which usernames exist by timing the answers.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', HASH_ROUNDS)

// POST /api/auth/register
export async function register(req, res) {
  const { name, username, password } = req.valid.body

  // Never store the password itself, only a one-way hash of it.
  const passwordHash = await bcrypt.hash(password, HASH_ROUNDS)

  let user
  try {
    user = await User.create({ name, username, passwordHash })
  } catch (error) {
    // 11000 is MongoDB's "duplicate key" error: the unique index on `username`
    // refused a second account with this name. Relying on the index (instead of
    // checking first) is also safe when two sign-ups arrive at the same moment.
    if (error.code === 11000) {
      throw httpError(409, 'USERNAME_TAKEN', 'That username is taken. Try another one.')
    }
    throw error
  }

  setAuthCookie(res, user._id)
  res.status(201).json({ user: await buildProfile(user) })
}

// POST /api/auth/login
export async function login(req, res) {
  const { username, password } = req.valid.body

  // The hash is hidden by default (select: false), so we ask for it here.
  const user = await User.findOne({ username }).select('+passwordHash')
  const passwordMatches = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH)

  // One answer for both mistakes: never reveal whether the username exists.
  if (!user || !passwordMatches) {
    throw httpError(401, 'INVALID_CREDENTIALS', 'That username and password do not match.')
  }

  setAuthCookie(res, user._id)
  res.json({ user: await buildProfile(user) })
}

// POST /api/auth/logout
export function logout(req, res) {
  clearAuthCookie(res)
  res.status(204).end()
}

// GET /api/auth/me — who is logged in? The frontend asks this on every page load.
export async function getMe(req, res) {
  res.json({ user: await buildProfile(req.user) })
}
