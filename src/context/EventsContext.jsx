import { createContext, useContext, useRef, useState } from 'react'
import { EVENTS } from '../data/events.js'
import { useUser } from './UserContext.jsx'
import { useNotifications } from './NotificationsContext.jsx'
import { getMyRole, makeId, spotsLeft } from '../utils/events.js'

/*
  EventsContext — every plan, and everything you can do to one:
  create, join, leave, approve requests, comment, check in and review.

  All data lives in React state, so it resets when you refresh the page.
  Each function below is the frontend twin of an API call the backend
  will offer later (the matching endpoint is noted beside it).

  The pattern is always the same:
    1. look at the current event,
    2. check the rule (is there a seat? am I the host?),
    3. save a changed COPY of the event with updateEvent().
  We never edit an event object in place — React only notices new objects.
*/

const EventsContext = createContext(null)

// DEMO ONLY: with no server there is no real host to answer a request,
// so we pretend they reply after a few seconds.
const FAKE_HOST_REPLY_MS = 4500

export function EventsProvider({ children }) {
  const { currentUser, getUser } = useUser()
  const { addNotification, showToast } = useNotifications()

  const [events, setEvents] = useState(EVENTS)
  const [reviews, setReviews] = useState([])

  // Timers for the fake host replies, so we can cancel one if you withdraw.
  const replyTimers = useRef({})

  // null while nobody is logged in. Every function below that uses it is
  // only reachable from a button a logged-in person can see.
  const myId = currentUser ? currentUser.id : null

  function getEvent(eventId) {
    return events.find((event) => event.id === eventId)
  }

  // Replace one event with a changed copy. `change` receives the old event
  // and returns the new one.
  function updateEvent(eventId, change) {
    setEvents((current) => current.map((event) => (event.id === eventId ? change(event) : event)))
  }

  // ---------- Creating and cancelling ----------

  // POST /api/events
  function createEvent(fields) {
    const event = {
      ...fields,
      id: makeId('evt'),
      hostId: myId,
      status: 'open',
      members: [],
      guestRequests: [],
      comments: [],
      checkInCode: makeId('').slice(1).toUpperCase(),
      checkedIn: [],
    }
    setEvents((current) => [event, ...current])
    showToast('Your plan is live.')
    return event.id
  }

  // POST /api/events/:id/cancel
  function cancelEvent(eventId) {
    updateEvent(eventId, (event) => ({ ...event, status: 'cancelled' }))
    showToast('Plan cancelled. Everyone with a seat has been told.')
  }

  // ---------- Joining and leaving ----------

  // POST /api/events/:id/join
  function joinEvent(eventId) {
    const event = getEvent(eventId)
    if (!event || getMyRole(event, myId) !== 'none') return

    if (spotsLeft(event) === 0) {
      showToast('That plan just filled up.')
      return
    }

    const isInstant = event.joinMode === 'instant'
    const membership = { userId: myId, status: isInstant ? 'confirmed' : 'pending', guests: 0 }
    updateEvent(eventId, (current) => ({ ...current, members: [...current.members, membership] }))

    if (isInstant) {
      showToast("You're in. The group chat is open.")
      return
    }

    showToast('Request sent. A pending request does not hold a seat.')
    const host = getUser(event.hostId)

    // DEMO ONLY: the host "approves" after a short wait.
    replyTimers.current[eventId] = setTimeout(() => {
      updateEvent(eventId, (current) => approveIfSeatFree(current, myId))
      addNotification(`${host.name} approved your request for ${event.title}.`, `/events/${eventId}`)
      showToast(`${host.name.split(' ')[0]} approved your request.`)
    }, FAKE_HOST_REPLY_MS)
  }

  // POST /api/events/:id/leave
  function leaveEvent(eventId) {
    clearTimeout(replyTimers.current[eventId])
    // Leaving frees your seat AND any guest seat attached to you.
    updateEvent(eventId, (event) => ({
      ...event,
      members: event.members.filter((member) => member.userId !== myId),
      guestRequests: event.guestRequests.filter((request) => request.userId !== myId),
    }))
    showToast('You left the plan. Your seat is free again.')
  }

  // ---------- Host controls ----------

  // PATCH /api/events/:id/requests/:membershipId
  function respondToJoinRequest(eventId, userId, accept) {
    const event = getEvent(eventId)
    const person = getUser(userId)

    if (!accept) {
      updateEvent(eventId, (current) => ({
        ...current,
        members: current.members.filter((member) => member.userId !== userId),
      }))
      showToast(`Declined ${person.name}.`)
      return
    }

    if (spotsLeft(event) === 0) {
      showToast('No seats left. Free one up before approving.')
      return
    }

    updateEvent(eventId, (current) => approveIfSeatFree(current, userId))
    showToast(`${person.name} is in.`)
  }

  // PATCH /api/events/:id/guest-requests/:requestId
  function respondToGuestRequest(eventId, requestId, accept) {
    const event = getEvent(eventId)
    const request = event.guestRequests.find((item) => item.id === requestId)

    if (accept && spotsLeft(event) < request.count) {
      showToast('Not enough seats for that guest.')
      return
    }

    updateEvent(eventId, (current) => applyGuestDecision(current, requestId, accept))
    showToast(accept ? 'Guest approved. Seat reserved.' : 'Guest request declined.')
  }

  // ---------- Guests ----------

  // POST /api/events/:id/guest-requests
  function requestGuest(eventId, count, note) {
    const event = getEvent(eventId)
    const request = { id: makeId('gst'), userId: myId, count, note, status: 'pending' }
    updateEvent(eventId, (current) => ({
      ...current,
      guestRequests: [...current.guestRequests, request],
    }))
    showToast('Guest request sent to the host.')

    // DEMO ONLY: the host answers after a short wait.
    const host = getUser(event.hostId)
    const willFit = spotsLeft(event) >= count
    setTimeout(() => {
      updateEvent(eventId, (current) => applyGuestDecision(current, request.id, willFit))
      addNotification(
        willFit
          ? `${host.name} approved your +${count} for ${event.title}.`
          : `${host.name} could not fit your guest into ${event.title}.`,
        `/events/${eventId}`,
      )
    }, FAKE_HOST_REPLY_MS)
  }

  // ---------- Comments ----------

  // POST /api/events/:id/comments
  function addComment(eventId, body, parentId = null) {
    const comment = {
      id: makeId('cmt'),
      authorId: myId,
      body,
      createdAt: new Date().toISOString(),
      parentId,
    }
    updateEvent(eventId, (event) => ({ ...event, comments: [...event.comments, comment] }))
  }

  // DELETE /api/comments/:id  (also removes any replies to it)
  function deleteComment(eventId, commentId) {
    updateEvent(eventId, (event) => ({
      ...event,
      comments: event.comments.filter(
        (comment) => comment.id !== commentId && comment.parentId !== commentId,
      ),
    }))
    showToast('Comment deleted.')
  }

  // ---------- Attendance and reviews ----------

  // POST /api/events/:id/check-in — returns true when the code matched.
  function checkIn(eventId, code) {
    const event = getEvent(eventId)
    const isCorrect = code.trim().toUpperCase() === event.checkInCode
    if (!isCorrect) return false

    updateEvent(eventId, (current) => ({ ...current, checkedIn: [...current.checkedIn, myId] }))
    showToast('Checked in. Have a good one.')
    return true
  }

  // POST /api/events/:id/reviews
  // `newReviews` is a list like [{ revieweeId, overall, reliability, respect, tags, note }].
  function submitReviews(eventId, newReviews) {
    const stamped = newReviews.map((review) => ({ ...review, eventId, reviewerId: myId }))
    setReviews((current) => [...current, ...stamped])
    showToast('Ratings sent. They stay hidden until the other person rates too.')
  }

  // Have I already rated people from this event?
  function hasReviewed(eventId) {
    return reviews.some((review) => review.eventId === eventId && review.reviewerId === myId)
  }

  const value = {
    events,
    getEvent,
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

// ---------- Helpers (plain functions, no React) ----------

// Turn a pending member into a confirmed one — but only if a seat is free.
// On the server this check and the update must happen in ONE transaction,
// otherwise two people could grab the last seat at the same moment.
function approveIfSeatFree(event, userId) {
  if (spotsLeft(event) === 0) return event
  return {
    ...event,
    members: event.members.map((member) =>
      member.userId === userId && member.status === 'pending'
        ? { ...member, status: 'confirmed' }
        : member,
    ),
  }
}

// Mark a guest request approved/declined. Approval also adds the guest
// seats to the member who asked, so the seat count goes up exactly once.
function applyGuestDecision(event, requestId, accept) {
  const request = event.guestRequests.find((item) => item.id === requestId)
  if (!request || request.status !== 'pending') return event

  return {
    ...event,
    guestRequests: event.guestRequests.map((item) =>
      item.id === requestId ? { ...item, status: accept ? 'approved' : 'declined' } : item,
    ),
    members: event.members.map((member) =>
      accept && member.userId === request.userId
        ? { ...member, guests: member.guests + request.count }
        : member,
    ),
  }
}
