// Small pure functions that answer questions about an event.
// "Pure" means: same input -> same output, and they never change anything.
// Keeping these rules in one place means every page agrees on them.

/**
 * How many seats are taken.
 * The host takes one seat, each confirmed member takes one,
 * and each approved extra guest takes one more.
 */
export function seatsTaken(event) {
  const confirmed = event.members.filter((member) => member.status === 'confirmed')
  const guests = confirmed.reduce((total, member) => total + member.guests, 0)
  return 1 + confirmed.length + guests
}

export function spotsLeft(event) {
  return Math.max(0, event.capacity - seatsTaken(event))
}

/** The given user's membership in an event, or undefined if they have none. */
export function getMembership(event, userId) {
  return event.members.find((member) => member.userId === userId)
}

/**
 * How one user relates to one event. Returns one of:
 * 'host' | 'confirmed' | 'pending' | 'none'
 */
export function getMyRole(event, userId) {
  if (event.hostId === userId) return 'host'
  const membership = getMembership(event, userId)
  return membership ? membership.status : 'none'
}

/**
 * Where the event is in its life. Worked out from the clock, not stored,
 * so it can never go stale. Returns one of:
 * 'cancelled' | 'upcoming' | 'live' | 'past'
 */
export function getPhase(event) {
  if (event.status === 'cancelled') return 'cancelled'
  const now = Date.now()
  if (now < new Date(event.startAt).getTime()) return 'upcoming'
  if (now < new Date(event.endAt).getTime()) return 'live'
  return 'past'
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

/**
 * Can people still rate each other for this plan? Ratings open when it ends
 * and close 7 days later. (The server checks this rule again.)
 */
export function canStillReview(event) {
  if (getPhase(event) !== 'past') return false
  return Date.now() - new Date(event.endAt).getTime() <= SEVEN_DAYS_MS
}

/** Everyone holding a seat: the host first, then confirmed members. */
export function getAttendeeIds(event) {
  const confirmed = event.members
    .filter((member) => member.status === 'confirmed')
    .map((member) => member.userId)
  return [event.hostId, ...confirmed]
}

export function formatCost(cost) {
  return cost > 0 ? `₹${cost}` : 'Free'
}

/** A short random id, e.g. "toast-k3j9x2". Used to tell toasts apart. */
export function makeId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`
}
