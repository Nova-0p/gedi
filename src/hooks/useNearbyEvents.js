import { useEffect, useState } from 'react'
import { api } from '../api/client.js'
import { useUser } from '../context/UserContext.jsx'

// Wait this long after the last change (e.g. dragging the radius slider) before asking the server.
const DEBOUNCE_MS = 300

/**
 * The heart of Discover: which plans are inside my radius?
 *
 * Asks the server (GET /api/events/nearby), which finds them with one MongoDB
 * $geoNear query. Each plan comes back with a `distance` in km.
 *
 * Returns { events, loading, error }.
 *
 * Two details that keep it fast and correct:
 *   - debounce: dragging the slider changes the radius many times a second;
 *     we only ask once the slider has rested for 300 ms.
 *   - `ignore`: if an old, slow answer arrives after a newer request was sent,
 *     we throw it away, so it can never replace the newer list.
 */
export function useNearbyEvents({ center, radiusKm, category, onlyOpen, sortBy }) {
  const { currentUser, rememberPeople } = useUser()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const myId = currentUser ? currentUser.id : null
  const { lat, lng } = center

  useEffect(() => {
    let ignore = false
    setLoading(true)

    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ lat, lng, radiusKm, onlyOpen, sort: sortBy })
      // 'all' means "no category filter", so we leave it out.
      if (category !== 'all') params.set('category', category)

      try {
        const data = await api(`/events/nearby?${params}`)
        if (ignore) return
        rememberPeople(data.people)
        setEvents(data.events)
        setError('')
      } catch (apiError) {
        if (ignore) return
        setError(apiError.message)
      }
      setLoading(false)
    }, DEBOUNCE_MS)

    // Runs when the inputs change again (or the page closes):
    // cancel the waiting request, and ignore any answer still on its way.
    return () => {
      ignore = true
      clearTimeout(timer)
    }
    // myId: logging in or out changes what each plan shows ("You're in"…).
    // rememberPeople is recreated every render, so it is left out on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, radiusKm, category, onlyOpen, sortBy, myId])

  return { events, loading, error }
}
