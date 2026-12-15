import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Flag, Lock, MapPin, Users } from 'lucide-react'
import Avatar from '../components/ui/Avatar.jsx'
import Button from '../components/ui/Button.jsx'
import CategoryArt, { toneFor } from '../components/ui/CategoryArt.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import Tag from '../components/ui/Tag.jsx'
import CommentSection from '../components/events/CommentSection.jsx'
import EventMap from '../components/events/EventMap.jsx'
import JoinPanel from '../components/events/JoinPanel.jsx'
import { useUser } from '../context/UserContext.jsx'
import { useEvent } from '../hooks/useEvent.js'
import { useReport } from '../hooks/useReport.js'
import { getCategoryLabel } from '../data/categories.js'
import { formatDay, formatTime } from '../utils/dates.js'
import { getAttendeeIds, getMyRole, getPhase } from '../utils/events.js'

/*
  EVENT DETAILS — everything about one plan.

  The id comes from the URL: /events/6650c… → useParams() gives
  { eventId: '6650c…' }, and useEvent() loads that plan from the server.

  Two columns: the story of the plan on the left, the action box
  (join / leave / check in…) on the right.
*/
export default function EventDetails() {
  const { eventId } = useParams()
  const { event, status } = useEvent(eventId)
  const { currentUser, isLoggedIn, getUser } = useUser()
  const report = useReport()

  if (!event && status === 'loading') {
    return <p className="loading label">Loading…</p>
  }

  if (!event) {
    return (
      <div className="page page--narrow">
        <EmptyState
          title={status === 'missing' ? "We can't find that plan." : 'Could not load this plan.'}
          text={status === 'missing' ? 'Check the link, or find another plan on the map.' : 'Check your connection and reload the page.'}
        >
          <Button to="/discover" variant="lime">
            Back to the map
          </Button>
        </EmptyState>
      </div>
    )
  }

  const host = getUser(event.hostId)
  // This page is public. A visitor who is not logged in has no id, so
  // their role is 'none' and the members-only parts below stay closed.
  const myId = currentUser ? currentUser.id : null
  const role = getMyRole(event, myId)
  const phase = getPhase(event)
  const hasSeat = role === 'host' || role === 'confirmed'
  const attendees = getAttendeeIds(event).map(getUser)

  return (
    <div className="page event">
      <Link to="/discover" className="back label">
        <ArrowLeft size={14} /> All plans
      </Link>

      {/* ---------- header ---------- */}
      <header className="event__head">
        <div className="event__art">
          <CategoryArt kind={event.art || event.category} tone={toneFor(event.id)} />
        </div>
        <div className="event__intro">
          <div className="event__tags">
            <Tag>{getCategoryLabel(event.category)}</Tag>
            <Tag>{event.joinMode === 'instant' ? 'Instant join' : 'Host approves'}</Tag>
            {event.guestsAllowed && <Tag>+1 on request</Tag>}
            {phase === 'live' && <Tag tone="lime">Happening now</Tag>}
            {phase === 'cancelled' && <Tag tone="ember">Cancelled</Tag>}
          </div>
          <h1 className="event__title">{event.title}</h1>
          <ul className="event__facts">
            <li>
              <CalendarDays size={18} />
              <span>
                <strong>{formatDay(event.startAt)}</strong>
                {formatTime(event.startAt)} – {formatTime(event.endAt)}
              </span>
            </li>
            <li>
              <MapPin size={18} />
              <span>
                <strong>{event.venue}</strong>
                {event.area}
              </span>
            </li>
          </ul>
        </div>
      </header>

      <div className="event__columns">
        {/* ---------- left: the story ---------- */}
        <div className="event__main">
          <section>
            <h2 className="section-title">The plan</h2>
            <p className="event__description">{event.description}</p>
            {event.guidelines && (
              <p className="event__guidelines">
                <span className="label">Good to know</span>
                {event.guidelines}
              </p>
            )}
          </section>

          {/* Only people with a seat see where exactly to meet. */}
          <section className={hasSeat ? 'private is-open' : 'private'}>
            <h2 className="section-title">
              <Lock size={16} /> Meeting point
            </h2>
            {hasSeat ? (
              <p>{event.meetingNote}</p>
            ) : (
              <p className="muted">
                The exact meeting point and the group chat open up once you have a seat.
              </p>
            )}
          </section>

          <section>
            <h2 className="section-title">
              <Users size={16} /> Who is going <span className="label muted">{attendees.length}</span>
            </h2>
            {/* Visitors see how many people are going, but not who. */}
            {isLoggedIn ? (
              <ul className="people">
                {attendees.map((person) => (
                  <li key={person.id}>
                    <Link to={`/profile/${person.id}`} className="person">
                      <Avatar user={person} size={40} />
                      <span>
                        <strong>{person.id === myId ? 'You' : person.name}</strong>
                        <span className="label muted">
                          {person.id === event.hostId ? 'Host' : person.occupation}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Log in to see who is going.</p>
            )}
          </section>

          {/* The question thread is for people with an account. */}
          {isLoggedIn ? (
            <CommentSection event={event} />
          ) : (
            <section className="comments">
              <h2 className="section-title">
                Questions <span className="label muted">{event.commentCount}</span>
              </h2>
              <p className="muted comments__note">Log in to read the questions and ask your own.</p>
              <Button to="/login" state={{ from: `/events/${event.id}` }} variant="line">
                Log in
              </Button>
            </section>
          )}
        </div>

        {/* ---------- right: the action box ---------- */}
        <aside className="event__side">
          <JoinPanel event={event} />

          <Link to={`/profile/${host.id}`} className="hostcard">
            <Avatar user={host} size={52} />
            <span>
              <span className="label muted">Hosted by</span>
              <strong>
                {host.name}
              </strong>
              <span className="muted">
                {host.reputation.count >= 3
                  ? `${host.reputation.average.toFixed(1)} from ${host.reputation.count} attendees`
                  : 'Not enough reviews yet'}{' '}
                · {host.hosted} hosted
              </span>
            </span>
          </Link>

          <div className="event__map">
            <EventMap center={event.coords} centerIsVenue />
            <p className="label muted">Approximate area. Always a public venue.</p>
          </div>

          {/* Reports are saved under your account, so this needs a login. */}
          {isLoggedIn && (
            <button type="button" className="event__report label" onClick={() => report('event', event.id)}>
              <Flag size={13} /> Report this plan
            </button>
          )}
        </aside>
      </div>
    </div>
  )
}
