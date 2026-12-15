import { useState } from 'react'
import { List, LocateFixed, Map as MapIcon } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import EventCard from '../components/events/EventCard.jsx'
import EventMap from '../components/events/EventMap.jsx'
import RadiusControl from '../components/events/RadiusControl.jsx'
import { useNearbyEvents } from '../hooks/useNearbyEvents.js'
import { useGeolocation } from '../hooks/useGeolocation.js'
import { AREAS, DEFAULT_AREA, RADIUS_STEPS } from '../data/areas.js'
import { CATEGORIES } from '../data/categories.js'

/*
  DISCOVER — the main screen: a radius, a list and a map.

  All the search settings are plain state in this component. Every time one
  changes, useNearbyEvents asks the server for the new list, and both the
  list and the map receive it as props. One source of truth, two views of it.
*/
export default function Discover() {

  // ----- search settings -----
  const [areaId, setAreaId] = useState(DEFAULT_AREA.id)
  const [radiusKm, setRadiusKm] = useState(5)
  const [category, setCategory] = useState('all')
  const [onlyOpen, setOnlyOpen] = useState(false)
  const [sortBy, setSortBy] = useState('distance')

  // ----- view state -----
  const [activeId, setActiveId] = useState(null) // follows the mouse (hover)
  const [pickedId, setPickedId] = useState(null) // the pin you clicked on the map
  const [mobileView, setMobileView] = useState('list') // phones show one at a time

  // The search centre is either a chosen area or the device's real position.
  const geolocation = useGeolocation()
  const usingDevice = areaId === 'device' && geolocation.position
  const center = usingDevice ? geolocation.position : AREAS.find((area) => area.id === areaId) || DEFAULT_AREA

  const { events: nearby, loading, error } = useNearbyEvents({ center, radiusKm, category, onlyOpen, sortBy })

  function handleLocate() {
    geolocation.locate()
    setAreaId('device')
  }

  // A pin was clicked: highlight its card and bring it into view.
  function handleSelect(eventId) {
    setActiveId(eventId)
    setPickedId(eventId)
    setMobileView('list')
    // Wait one tick so the list is visible again (phones hide it on the map
    // view) before we scroll to the card.
    setTimeout(() => {
      const card = document.getElementById(`card-${eventId}`)
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 0)
  }

  function widenRadius() {
    const next = RADIUS_STEPS[RADIUS_STEPS.indexOf(radiusKm) + 1]
    if (next) setRadiusKm(next)
  }

  return (
    <div className={`discover discover--${mobileView}`}>
      {/* ---------- left: controls and list ---------- */}
      <section className="discover__panel" aria-label="Plans near you">
        <header className="discover__head">
          <div className="discover__where">
            <label className="label" htmlFor="area">
              Plans near
            </label>
            <select
              id="area"
              className="select discover__area"
              value={areaId}
              onChange={(changeEvent) => setAreaId(changeEvent.target.value)}
            >
              {AREAS.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}, {area.city}
                </option>
              ))}
              {geolocation.position && <option value="device">My current location</option>}
            </select>
            <button type="button" className="discover__locate label" onClick={handleLocate}>
              <LocateFixed size={14} />
              {geolocation.status === 'loading' ? 'Finding you…' : 'Use my location'}
            </button>
          </div>
          {geolocation.status === 'denied' && (
            <p className="field__hint">
              Location is off, which is fine — pick an area from the list instead.
            </p>
          )}

          <RadiusControl radiusKm={radiusKm} onChange={setRadiusKm} />

          <div className="chips" role="group" aria-label="Filter by activity">
            <button
              type="button"
              className={category === 'all' ? 'chip is-active' : 'chip'}
              aria-pressed={category === 'all'}
              onClick={() => setCategory('all')}
            >
              Everything
            </button>
            {CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={category === item.id ? 'chip is-active' : 'chip'}
                aria-pressed={category === item.id}
                onClick={() => setCategory(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="discover__bar">
            <p className="label" aria-live="polite">
              <strong>{String(nearby.length).padStart(2, '0')}</strong> {nearby.length === 1 ? 'plan' : 'plans'} within{' '}
              {radiusKm} km
            </p>
            <label className="discover__toggle label">
              <input
                type="checkbox"
                checked={onlyOpen}
                onChange={(changeEvent) => setOnlyOpen(changeEvent.target.checked)}
              />
              Open spots only
            </label>
            <label className="discover__sort label">
              Sort
              <select value={sortBy} onChange={(changeEvent) => setSortBy(changeEvent.target.value)}>
                <option value="distance">Nearest</option>
                <option value="soonest">Soonest</option>
              </select>
            </label>
          </div>
        </header>

        {error && <p className="field__error discover__message">{error}</p>}

        {loading && nearby.length === 0 && !error ? (
          <p className="label muted discover__message">Looking around…</p>
        ) : nearby.length > 0 ? (
          <ul className="discover__list">
            {nearby.map((event, index) => (
              <li key={event.id}>
                <EventCard
                  event={event}
                  number={String(index + 1).padStart(2, '0')}
                  isActive={event.id === activeId}
                  isPicked={event.id === pickedId}
                  onHover={setActiveId}
                />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="Nothing inside this circle yet."
            text="Widen your radius, clear the filters — or be the one who starts something."
          >
            {radiusKm < 50 && (
              <Button variant="lime" onClick={widenRadius}>
                Widen the radius
              </Button>
            )}
            {category !== 'all' && (
              <Button variant="line" onClick={() => setCategory('all')}>
                Clear filter
              </Button>
            )}
            <Button variant="line" to="/create">
              Host a plan
            </Button>
          </EmptyState>
        )}
      </section>

      {/* ---------- right: map ---------- */}
      <section className="discover__map" aria-label="Map of plans">
        <EventMap center={center} radiusKm={radiusKm} events={nearby} activeId={activeId} onSelect={handleSelect} />
      </section>

      {/* ---------- phones: switch between list and map ---------- */}
      <button
        type="button"
        className="discover__switch label"
        onClick={() => setMobileView(mobileView === 'list' ? 'map' : 'list')}
      >
        {mobileView === 'list' ? <MapIcon size={16} /> : <List size={16} />}
        {mobileView === 'list' ? 'Map' : 'List'}
      </button>
    </div>
  )
}
