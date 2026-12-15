import { useState } from 'react'
import { ArrowRight, MessageCircle, Star } from 'lucide-react'
import Button from '../ui/Button.jsx'
import SeatMeter from '../ui/SeatMeter.jsx'
import HostRequests from './HostRequests.jsx'
import { useUser } from '../../context/UserContext.jsx'
import { useEvents } from '../../context/EventsContext.jsx'
import {
  canStillReview,
  formatCost,
  getMembership,
  getMyRole,
  getPhase,
  seatsTaken,
  spotsLeft,
} from '../../utils/events.js'

/*
  The action box on an event page. What it shows depends on two things:

    phase  (when)  upcoming | live | past | cancelled
    role   (who)   none | pending | confirmed | host

  Each combination gets its own small block below. Reading the if-statements
  from top to bottom is reading the product rules.
*/
export default function JoinPanel({ event }) {
  const { currentUser } = useUser()
  const { joinEvent, leaveEvent, cancelEvent, hasReviewed } = useEvents()

  // A visitor who is not logged in has no id, so their role is 'none'.
  const myId = currentUser ? currentUser.id : null
  const role = getMyRole(event, myId)
  const phase = getPhase(event)
  const hasSeat = role === 'host' || role === 'confirmed'
  const checkedIn = event.checkedIn.includes(myId)

  return (
    <div className="join">
      <div className="join__numbers">
        <p>
          <span className="join__big">
            {seatsTaken(event)}
            <small>/{event.capacity}</small>
          </span>
          <span className="label">seats taken</span>
        </p>
        <p>
          <span className="join__big">{formatCost(event.cost)}</span>
          <span className="label">{event.cost > 0 ? 'per person, roughly' : 'no cost'}</span>
        </p>
      </div>
      <SeatMeter event={event} />

      <div className="join__actions">{renderActions()}</div>
    </div>
  )

  function renderActions() {
    // ----- It is over, or it was called off -----
    if (phase === 'cancelled') {
      return <p className="join__status">This plan was cancelled by the host.</p>
    }

    if (phase === 'past') {
      if (hasSeat && checkedIn && canStillReview(event)) {
        return hasReviewed(event.id) ? (
          <p className="join__status">Ratings sent. Thanks for showing up.</p>
        ) : (
          <>
            <p className="join__status">You were there. Rate the people you met.</p>
            <Button to={`/review/${event.id}`} variant="lime">
              <Star /> Rate attendees <ArrowRight />
            </Button>
          </>
        )
      }
      return <p className="join__status">This plan has finished.</p>
    }

    // ----- You are not logged in: look, but joining needs an account -----
    if (!currentUser) {
      return (
        <>
          {/* `state.from` brings them back to this plan after logging in */}
          <Button to="/login" state={{ from: `/events/${event.id}` }} variant="lime" size="lg">
            Log in to join <ArrowRight />
          </Button>
          <p className="muted join__hint">Browsing is open to everyone. Taking a seat needs an account.</p>
        </>
      )
    }

    // ----- You are the host -----
    if (role === 'host') {
      return (
        <>
          <p className="join__status">You are hosting this.</p>
          {/* Only the host receives the code. They show it at the venue so people can check in. */}
          {phase === 'live' && (
            <div className="checkin">
              <p className="label">Check-in code — show it to your group</p>
              <p className="join__big">{event.checkInCode}</p>
            </div>
          )}
          <HostRequests event={event} />
          <Button to={`/messages/${event.id}`} variant="ink">
            <MessageCircle /> Open group chat
          </Button>
          {phase === 'upcoming' && (
            <Button
              variant="danger"
              onClick={() => {
                // A destructive action always asks first.
                if (window.confirm('Cancel this plan for everyone?')) cancelEvent(event.id)
              }}
            >
              Cancel plan
            </Button>
          )}
        </>
      )
    }

    // ----- You have a seat -----
    if (role === 'confirmed') {
      return (
        <>
          <p className="join__status">You have a seat.</p>
          {phase === 'live' && <CheckInForm event={event} checkedIn={checkedIn} />}
          <Button to={`/messages/${event.id}`} variant="ink">
            <MessageCircle /> Open group chat
          </Button>
          {phase === 'upcoming' && event.guestsAllowed && <GuestRequestForm event={event} />}
          {phase === 'upcoming' && (
            <Button variant="ghost" onClick={() => leaveEvent(event.id)}>
              Leave this plan
            </Button>
          )}
        </>
      )
    }

    // ----- You asked, and the host has not answered yet -----
    if (role === 'pending') {
      return (
        <>
          <p className="join__status">
            Request sent. The host will get back to you — a pending request does not hold a seat.
          </p>
          <Button variant="line" onClick={() => leaveEvent(event.id)}>
            Withdraw request
          </Button>
        </>
      )
    }

    // ----- You are not part of this yet -----
    if (spotsLeft(event) === 0) {
      return <Button disabled>All seats taken</Button>
    }

    return (
      <>
        <Button variant="lime" size="lg" onClick={() => joinEvent(event.id)}>
          {event.joinMode === 'instant' ? 'Join this plan' : 'Ask to join'} <ArrowRight />
        </Button>
        <p className="muted join__hint">
          {event.joinMode === 'instant'
            ? 'Instant join — your seat is confirmed right away.'
            : 'The host approves each request.'}
        </p>
      </>
    )
  }
}

// ---------- Check-in: type the code the host shows at the venue ----------

function CheckInForm({ event, checkedIn }) {
  const { checkIn } = useEvents()
  const [code, setCode] = useState('')
  const [isWrong, setIsWrong] = useState(false)
  const [isSending, setIsSending] = useState(false)

  if (checkedIn) {
    return <p className="join__checked label">✓ Checked in</p>
  }

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    setIsSending(true)
    const result = await checkIn(event.id, code)
    setIsSending(false)
    setIsWrong(result === 'wrong-code')
  }

  return (
    <form className="checkin" onSubmit={handleSubmit}>
      <label className="label" htmlFor="checkin-code">
        Check-in code from the host
      </label>
      <div className="checkin__row">
        <input
          id="checkin-code"
          className="input checkin__input"
          value={code}
          onChange={(changeEvent) => setCode(changeEvent.target.value.toUpperCase())}
          placeholder="••••••"
          maxLength={6}
          autoComplete="off"
          aria-invalid={isWrong}
        />
        <Button type="submit" variant="lime" disabled={code.length < 4 || isSending}>
          Check in
        </Button>
      </div>
      {isWrong && <p className="field__error">That code does not match. Ask the host to show it again.</p>}
    </form>
  )
}

// ---------- Ask the host if you can bring someone ----------

function GuestRequestForm({ event }) {
  const { currentUser } = useUser()
  const { requestGuest } = useEvents()
  const [isOpen, setIsOpen] = useState(false)
  const [note, setNote] = useState('')

  const membership = getMembership(event, currentUser.id)
  const myRequest = event.guestRequests.find((request) => request.userId === currentUser.id)

  if (membership.guests > 0) {
    return <p className="join__checked label">✓ Bringing +{membership.guests}</p>
  }
  if (myRequest && myRequest.status === 'pending') {
    return <p className="label muted">Guest request sent — waiting on the host</p>
  }
  if (myRequest && myRequest.status === 'declined') {
    return <p className="label muted">The host could not fit your guest</p>
  }

  if (!isOpen) {
    return (
      <Button variant="line" onClick={() => setIsOpen(true)}>
        Bring a +1
      </Button>
    )
  }

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    const sent = await requestGuest(event.id, note.trim())
    if (sent) setIsOpen(false)
  }

  return (
    <form className="checkin" onSubmit={handleSubmit}>
      <label className="label" htmlFor="guest-note">
        A note for the host (optional)
      </label>
      <input
        id="guest-note"
        className="input"
        value={note}
        onChange={(changeEvent) => setNote(changeEvent.target.value)}
        placeholder="Who are you bringing?"
        maxLength={120}
      />
      <p className="field__hint">A guest takes one seat. Asking does not reserve it.</p>
      <div className="checkin__row">
        <Button type="submit" variant="lime">
          Send request
        </Button>
        <Button variant="ghost" onClick={() => setIsOpen(false)}>
          Never mind
        </Button>
      </div>
    </form>
  )
}
