// Date helpers. Everything is stored as an ISO string ("2026-12-12T18:00:00.000Z")
// and only turned into friendly text at the moment it is shown.

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * A date N days from today at a fixed clock time.
 * The mock data uses this so the demo events are always "this week",
 * no matter what day you run the app.
 */
export function inDays(days, hour = 18, minute = 0) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}

/**
 * The next time a given weekday comes round (0 = Sunday … 6 = Saturday).
 * Always at least one day ahead, so it is never "today".
 * Lets "Saturday Night Bowling" really fall on a Saturday.
 */
export function nextWeekday(weekday, hour = 18, minute = 0) {
  const today = new Date().getDay()
  const daysAhead = ((weekday - today + 7) % 7) || 7
  return inDays(daysAhead, hour, minute)
}

/** A date N minutes from now (negative = in the past), rounded to 5 minutes. */
export function inMinutes(minutes) {
  const fiveMinutes = 5 * 60 * 1000
  const time = Date.now() + minutes * 60 * 1000
  return new Date(Math.round(time / fiveMinutes) * fiveMinutes).toISOString()
}

function startOfDay(date) {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

/** "Today", "Tomorrow", "Saturday" or "Sat 19 Dec" — whichever reads best. */
export function formatDay(iso) {
  const date = new Date(iso)
  const dayGap = Math.round((startOfDay(date) - startOfDay(new Date())) / DAY_MS)

  if (dayGap === 0) return 'Today'
  if (dayGap === 1) return 'Tomorrow'
  if (dayGap === -1) return 'Yesterday'
  if (dayGap > 1 && dayGap < 7) {
    return date.toLocaleDateString('en-IN', { weekday: 'long' })
  }
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

/** "6:00 pm" */
export function formatTime(iso) {
  return new Date(iso)
    .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
    .toLowerCase()
}

/** "Saturday · 6:00 pm – 8:00 pm" */
export function formatWhen(startIso, endIso) {
  return `${formatDay(startIso)} · ${formatTime(startIso)} – ${formatTime(endIso)}`
}

/** "just now", "12 min ago", "3 h ago", "2 d ago" */
export function timeAgo(iso) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return `${Math.round(hours / 24)} d ago`
}

/** Turns a Date into the value a <input type="datetime-local"> expects. */
export function toInputValue(iso) {
  const date = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}
