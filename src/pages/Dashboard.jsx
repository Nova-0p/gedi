import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Star } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import EventCard from '../components/events/EventCard.jsx'
import HostRequests from '../components/events/HostRequests.jsx'
import { useUser } from '../context/UserContext.jsx'
import { useEvents } from '../context/EventsContext.jsx'
import { useNotifications } from '../context/NotificationsContext.jsx'
import { useChat } from '../context/ChatContext.jsx'
import { timeAgo } from '../utils/dates.js'
import { getMyRole, getPhase } from '../utils/events.js'

/*
  DASHBOARD — "what am I part of?" (Discover answers "what is out there?")

  We sort every event into one of four tabs, based on the signed-in user's
  role in it and whether it has happened yet.
*/

const TABS = [
  { id: 'upcoming', label: 'Going' },
  { id: 'hosting', label: 'Hosting' },
  { id: 'pending', label: 'Pending' },
  { id: 'past', label: 'Past' },
]

export default function Dashboard() {
  const { currentUser } = useUser()
  const { events, hasReviewed } = useEvents()
  const { notifications } = useNotifications()
  const { totalUnread } = useChat()
  const [tab, setTab] = useState('upcoming')

  // Sort my events into the four groups.
  const groups = { upcoming: [], hosting: [], pending: [], past: [] }
  for (const event of events) {
    const role = getMyRole(event, currentUser.id)
    const phase = getPhase(event)
    if (role === 'none') continue

    if (phase === 'past' || phase === 'cancelled') {
      if (role !== 'pending') groups.past.push(event)
    } else if (role === 'host') {
      groups.hosting.push(event)
    } else if (role === 'pending') {
      groups.pending.push(event)
    } else {
      groups.upcoming.push(event)
    }
  }
  // Soonest first (most recent first for the past).
  groups.upcoming.sort((a, b) => new Date(a.startAt) - new Date(b.startAt))
  groups.past.sort((a, b) => new Date(b.startAt) - new Date(a.startAt))

  const waitingOnMe = groups.hosting.reduce(
    (count, event) =>
      count +
      event.members.filter((member) => member.status === 'pending').length +
      event.guestRequests.filter((request) => request.status === 'pending').length,
    0,
  )
  const toReview = groups.past.filter(
    (event) => event.checkedIn.includes(currentUser.id) && !hasReviewed(event.id),
  )

  const visible = groups[tab]
  const firstName = currentUser.name.split(' ')[0]

  return (
    <div className="page dashboard">
      <header className="page__head">
        <p className="label">Your dashboard</p>
        <h1 className="page__title">
          {greeting()}, <span className="serif">{firstName}.</span>
        </h1>
      </header>

      {/* ---------- the numbers that need attention ---------- */}
      <ul className="stats">
        <li>
          <span className="stats__number">{String(groups.upcoming.length).padStart(2, '0')}</span>
          <span className="label">plans you’re going to</span>
        </li>
        <li className={waitingOnMe > 0 ? 'is-hot' : ''}>
          <span className="stats__number">{String(waitingOnMe).padStart(2, '0')}</span>
          <span className="label">requests waiting on you</span>
        </li>
        <li>
          <Link to="/messages">
            <span className="stats__number">{String(totalUnread).padStart(2, '0')}</span>
            <span className="label">unread messages</span>
          </Link>
        </li>
        <li>
          <Link to="/profile">
            <span className="stats__number">{currentUser.reputation.average.toFixed(1)}</span>
            <span className="label">rating from {currentUser.reputation.count} attendees</span>
          </Link>
        </li>
      </ul>

      {toReview.length > 0 && (
        <Link to={`/review/${toReview[0].id}`} className="nudge">
          <Star size={18} />
          <span>
            <strong>{toReview[0].title}</strong> is over. Rate the people you met — it stays anonymous.
          </span>
          <ArrowRight size={18} />
        </Link>
      )}

      <div className="dashboard__columns">
        {/* ---------- my plans ---------- */}
        <section>
          <div className="tabs" role="tablist" aria-label="Your plans">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={tab === item.id ? 'tab is-active' : 'tab'}
                onClick={() => setTab(item.id)}
              >
                {item.label}
                <span className="label">{groups[item.id].length}</span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <EmptyState title="Nothing here yet." text="Plans you join or host will show up in this tab.">
              <Button to="/discover" variant="lime">
                Find a plan
              </Button>
              <Button to="/create" variant="line">
                Host one
              </Button>
            </EmptyState>
          ) : (
            <ul className="dashboard__list">
              {visible.map((event) => (
                <li key={event.id}>
                  <EventCard event={event}>
                    {/* Hosts get their approve/decline controls right in the list. */}
                    {tab === 'hosting' && <HostRequests event={event} />}
                    {tab === 'past' && toReview.includes(event) && (
                      <Button to={`/review/${event.id}`} variant="lime" size="sm">
                        <Star /> Rate attendees
                      </Button>
                    )}
                  </EventCard>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ---------- recent activity ---------- */}
        <aside className="activity" aria-labelledby="activity-title">
          <h2 id="activity-title" className="section-title">
            Lately
          </h2>
          <ul>
            {notifications.slice(0, 6).map((item) => (
              <li key={item.id}>
                <Link to={item.link} className="activity__item">
                  <span>{item.text}</span>
                  <span className="label muted">{timeAgo(item.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  )
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Morning'
  if (hour < 17) return 'Afternoon'
  return 'Evening'
}
