import { Link } from 'react-router-dom'
import CategoryArt, { toneFor } from '../ui/CategoryArt.jsx'
import SeatMeter from '../ui/SeatMeter.jsx'
import Tag from '../ui/Tag.jsx'
import { useUser } from '../../context/UserContext.jsx'
import { formatWhen } from '../../utils/dates.js'
import { formatDistance } from '../../utils/geo.js'
import { formatCost, getMyRole, getPhase } from '../../utils/events.js'

/*
  One plan as a row in a list. Used on Discover, the Dashboard and profiles.

  Props
    event      the event (with `distance` in km, if we know it)
    number     optional "01", "02"… that matches the pin on the map
    isActive   highlight this row (its pin is selected)
    isPicked   stronger highlight: its pin was clicked on the map
    onHover    called with the event id on mouse-over, so the map can respond
    children   optional extra controls shown under the row (host actions)
*/
export default function EventCard({ event, number, isActive, isPicked, onHover, children }) {
  const { currentUser, getUser } = useUser()
  const host = getUser(event.hostId)
  // `currentUser?.id` gives undefined for a visitor who is not logged in,
  // and getMyRole then answers 'none' — so no "You host" tags for them.
  const role = getMyRole(event, currentUser?.id)
  const phase = getPhase(event)

  return (
    <article
      id={`card-${event.id}`}
      className={`card ${isActive ? 'is-active' : ''} ${isPicked ? 'is-picked' : ''}`}
      onMouseEnter={onHover ? () => onHover(event.id) : undefined}
    >
      <Link to={`/events/${event.id}`} className="card__link">
        <div className="card__art">
          <CategoryArt kind={event.art || event.category} tone={toneFor(event.id)} />
          {number && <span className="card__number label">{number}</span>}
        </div>

        <div className="card__body">
          <div className="card__tags">
            {phase === 'live' && <Tag tone="lime">Happening now</Tag>}
            {phase === 'cancelled' && <Tag tone="ember">Cancelled</Tag>}
            {role === 'host' && <Tag tone="ink">You host</Tag>}
            {role === 'confirmed' && <Tag tone="ink">You’re in</Tag>}
            {role === 'pending' && <Tag>Request pending</Tag>}
          </div>
          <h3 className="card__title">{event.title}</h3>
          <p className="label card__when">{formatWhen(event.startAt, event.endAt)}</p>
          <p className="card__where muted">
            {event.venue} · hosted by {host.name.split(' ')[0]}
          </p>
          <div className="card__foot">
            <SeatMeter event={event} />
            <span className="label">{formatCost(event.cost)}</span>
          </div>
        </div>

        {event.distance !== undefined && (
          <p className="card__distance">{formatDistance(event.distance)}</p>
        )}
      </Link>

      {children && <div className="card__extra">{children}</div>}
    </article>
  )
}
