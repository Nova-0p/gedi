import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../api/client.js'
import { useUser } from './UserContext.jsx'
import { useNotifications } from './NotificationsContext.jsx'

/*
  EventsContext — the plans we have fetched from the server, and everything
  you can do to one: create, join, leave, approve requests, comment, check in
  and review.

  The server is the source of truth. This context is only a CACHE of the plans
  we have seen: `eventsById` = { [id]: event }.

  Every action follows the same pattern:
    1. call the API,
    2. the server checks the rules and answers with the whole updated plan
       (plus `people`, short profiles of everyone it mentions),
    3. we store that answer with rememberEvents() and show a toast.
  So the frontend never repeats a rule like "approving takes a seat";
  it simply shows what the server sends back.
*/

const EventsContext = createContext(null)

export function EventsProvider({ children }) {
  const { currentUser, getUser, rememberPeople } = useUser()
  const { showToast } = useNotifications()

  const [eventsById, setEventsById] = useState({})
  const [reviewedEventIds, setReviewedEventIds] = useState([])

  const myId = currentUser ? currentUser.id : null
  const events = Object.values(eventsById)

  // Someone else logged in (or out): forget the plans fetched for the last person,
  // because what a plan shows depends on who is looking. Then load which plans
  // the new person has already rated.
  useEffect(() => {
    setEventsById({})
    setReviewedEventIds([])
    if (!myId) return

    api('/reviews/mine')
      .then((data) => setReviewedEventIds(data.eventIds))
      .catch(() => {}) // not critical: the review page checks again
  }, [myId])

  function getEvent(eventId) {
    return eventsById[eventId]
  }

  // Store a server answer: { event, people } or { events, people }.
  function rememberEvents(data) {
    rememberPeople(data.people)
    const list = data.events || (data.event ? [data.event] : [])
    setEventsById((current) => {
      const next = { ...current }
      for (const event of list) {
        next[event.id] = event
      }
      return next
    })
  }

  // ---------- Loading ----------

  // GET /api/events/:id — throws if it fails (the page shows "not found").
  async function loadEvent(eventId) {
    const data = await api(`/events/${eventId}`)
    rememberEvents(data)
    return data.event
  }

  // GET /api/events/mine — every plan I host or joined. Used by the dashboard and messages.
  async function loadMyEvents() {
    const data = await api('/events/mine')
    rememberEvents(data)
    return data.events
  }

  // Calls an endpoint that changes a plan, stores the updated plan, shows a toast.
  // Returns true when it worked. On failure the server's message is shown instead.
  async function changeEvent(path, { method = 'POST', body, success } = {}) {
    try {
      const data = await api(path, { method, body })
      rememberEvents(data)
      if (success) showToast(success)
      return true
    } catch (error) {
      showToast(error.message)
      return false
    }
  }

  // ---------- Creating and cancelling ----------

  // POST /api/events — returns the new plan's id, or null if the server refused.
  async function createEvent(fields) {
    try {
      const data = await api('/events', { method: 'POST', body: fields })
      rememberEvents(data)
      showToast('Your plan is live.')
      return data.event.id
    } catch (error) {
      showToast(error.message)
      return null
    }
  }

  // POST /api/events/:id/cancel
  function cancelEvent(eventId) {
    return changeEvent(`/events/${eventId}/cancel`, {
      success: 'Plan cancelled. Everyone with a seat has been told.',
    })
  }

  // ---------- Joining and leaving ----------

  // POST /api/events/:id/join
  function joinEvent(eventId) {
    const isInstant = getEvent(eventId)?.joinMode === 'instant'
    return changeEvent(`/events/${eventId}/join`, {
      success: isInstant ? "You're in. The group chat is open." : 'Request sent. A pending request does not hold a seat.',
    })
  }

  // POST /api/events/:id/leave — also withdraws a pending request.
  function leaveEvent(eventId) {
    return changeEvent(`/events/${eventId}/leave`, { success: 'You left the plan. Your seat is free again.' })
  }

  // ---------- Host controls ----------

  // PATCH /api/events/:id/requests/:userId
  function respondToJoinRequest(eventId, userId, accept) {
    const name = getUser(userId).name
    return changeEvent(`/events/${eventId}/requests/${userId}`, {
      method: 'PATCH',
      body: { accept },
      success: accept ? `${name} is in.` : `Declined ${name}.`,
    })
  }

  // PATCH /api/events/:id/guest-requests/:requestId
  function respondToGuestRequest(eventId, requestId, accept) {
    return changeEvent(`/events/${eventId}/guest-requests/${requestId}`, {
      method: 'PATCH',
      body: { accept },
      success: accept ? 'Guest approved. Seat reserved.' : 'Guest request declined.',
    })
  }

  // ---------- Guests ----------

  // POST /api/events/:id/guest-requests — ask to bring one guest.
  function requestGuest(eventId, note) {
    return changeEvent(`/events/${eventId}/guest-requests`, {
      body: { note },
      success: 'Guest request sent to the host.',
    })
  }

  // ---------- Comments ----------

  // POST /api/events/:id/comments
  function addComment(eventId, body, parentId = null) {
    return changeEvent(`/events/${eventId}/comments`, { body: { body, parentId } })
  }

  // DELETE /api/events/:id/comments/:commentId (also removes any replies to it)
  function deleteComment(eventId, commentId) {
    return changeEvent(`/events/${eventId}/comments/${commentId}`, {
      method: 'DELETE',
      success: 'Comment deleted.',
    })
  }

  // ---------- Attendance and reviews ----------

  // POST /api/events/:id/check-in
  // Returns 'done', 'wrong-code' (the form shows that under the input) or 'failed'.
  async function checkIn(eventId, code) {
    try {
      const data = await api(`/events/${eventId}/check-in`, { method: 'POST', body: { code } })
      rememberEvents(data)
      showToast('Checked in. Have a good one.')
      return 'done'
    } catch (error) {
      if (error.code === 'WRONG_CODE') return 'wrong-code'
      showToast(error.message) // e.g. check-in has closed, or too many tries
      return 'failed'
    }
  }

  // POST /api/events/:id/reviews
  // `newReviews` is a list like [{ revieweeId, overall, reliability, respect, tags, note }].
  async function submitReviews(eventId, newReviews) {
    // A score of 0 means "not given": leave it out instead of sending 0.
    const reviews = newReviews.map((review) => ({
      revieweeId: review.revieweeId,
      overall: review.overall,
      reliability: review.reliability || undefined,
      respect: review.respect || undefined,
      tags: review.tags,
      note: review.note.trim(),
    }))

    try {
      await api(`/events/${eventId}/reviews`, { method: 'POST', body: { reviews } })
      setReviewedEventIds((current) => [...current, eventId])
      showToast('Ratings sent. They stay hidden until the other person rates too.')
      return true
    } catch (error) {
      showToast(error.message)
      return false
    }
  }

  // Have I already rated people from this event?
  function hasReviewed(eventId) {
    return reviewedEventIds.includes(eventId)
  }

  const value = {
    events,
    getEvent,
    rememberEvents,
    loadEvent,
    loadMyEvents,
    createEvent,
    cancelEvent,
    joinEvent,
    leaveEvent,
    respondToJoinRequest,
    respondToGuestRequest,
    requestGuest,
    addComment,
    deleteComment,
    checkIn,
    submitReviews,
    hasReviewed,
  }

  return <EventsContext.Provider value={value}>{children}</EventsContext.Provider>
}

export function useEvents() {
  return useContext(EventsContext)
}
