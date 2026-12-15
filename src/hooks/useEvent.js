import { useEffect, useState } from 'react'
import { useUser } from '../context/UserContext.jsx'
import { useEvents } from '../context/EventsContext.jsx'

/**
 * Loads one plan from the server when a page opens: const { event, status } = useEvent(eventId)
 *
 * status is 'loading' | 'ready' | 'missing' (no such plan) | 'error' (anything else).
 * `event` comes from the EventsContext cache, so after an action (join, comment…)
 * the page shows the updated plan straight away.
 *
 * It loads again when someone logs in or out, because what a plan shows
 * (the meeting point, pending requests…) depends on who is looking.
 */
export function useEvent(eventId) {
  const { currentUser, authChecked } = useUser()
  const { getEvent, loadEvent } = useEvents()
  const [status, setStatus] = useState('loading')

  const myId = currentUser ? currentUser.id : null

  useEffect(() => {
    // Wait until we know who is logged in, so we only load once.
    if (!authChecked) return

    let ignore = false // set when the page moves on before the answer arrives
    setStatus('loading')

    loadEvent(eventId)
      .then(() => {
        if (!ignore) setStatus('ready')
      })
      .catch((error) => {
        if (!ignore) setStatus(error.status === 404 ? 'missing' : 'error')
      })

    return () => {
      ignore = true
    }
    // loadEvent is recreated every render; we only care about these three.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, myId, authChecked])

  return { event: getEvent(eventId), status }
}
