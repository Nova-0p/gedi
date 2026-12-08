import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import CategoryArt, { toneFor } from '../ui/CategoryArt.jsx'
import SeatMeter from '../ui/SeatMeter.jsx'
import Reveal from '../../animations/Reveal.jsx'
import { useEvents } from '../../context/EventsContext.jsx'
import { useNearbyEvents } from '../../hooks/useNearbyEvents.js'
import { DEFAULT_AREA } from '../../data/areas.js'
import { formatDay, formatTime } from '../../utils/dates.js'
import { formatDistance } from '../../utils/geo.js'
import { formatCost } from '../../utils/events.js'

/*
  A sideways strip of real plans from the app's data.
  It is the hand-off from the story to the product: every poster is a link
  to an actual event page.
*/
export default function ThisWeek() {
  const { events } = useEvents()

  // The same hook the Discover page uses — the landing page shows real data.
  const nearby = useNearbyEvents({
    events,
    center: DEFAULT_AREA,
    radiusKm: 5,
    category: 'all',
    onlyOpen: false,
    sortBy: 'soonest',
  })

  return (
    <section id="this-week" className="week" data-nav="light">
      <header className="week__head">
        <Reveal as="h2" className="week__title" lines={['Within 5 km,', <>this <span className="serif">week.</span></>]} />
        <p className="label week__count">
          {String(nearby.length).padStart(2, '0')} plans near {DEFAULT_AREA.name}
          <span className="muted"> — drag or scroll sideways</span>
        </p>
      </header>

      {/* data-lenis-prevent lets this strip scroll sideways natively */}
      <ul className="week__strip" data-lenis-prevent-touch>
        {nearby.map((event, index) => (
          <li key={event.id} className="poster" style={{ '--i': index }}>
            <Link to={`/events/${event.id}`}>
              <div className="poster__art">
                <CategoryArt kind={event.art || event.category} tone={toneFor(event.id)} />
                <span className="poster__distance label">{formatDistance(event.distance)}</span>
              </div>
              <p className="label poster__when">
                {formatDay(event.startAt)} · {formatTime(event.startAt)}
              </p>
              <h3 className="poster__title">{event.title}</h3>
              <div className="poster__meta">
                <SeatMeter event={event} />
                <span className="label">{formatCost(event.cost)}</span>
              </div>
            </Link>
          </li>
        ))}
        <li className="poster poster--more">
          <Link to="/discover">
            <span>
              See the
              <br />
              whole map
            </span>
            <ArrowUpRight size={40} strokeWidth={1.5} />
          </Link>
        </li>
      </ul>
    </section>
  )
}
