import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Minus, Plus } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import CategoryArt from '../components/ui/CategoryArt.jsx'
import EventMap from '../components/events/EventMap.jsx'
import { useEvents } from '../context/EventsContext.jsx'
import { AREAS, DEFAULT_AREA } from '../data/areas.js'
import { CATEGORIES } from '../data/categories.js'
import { formatDay, formatTime, inDays, toInputValue } from '../utils/dates.js'
import { formatCost } from '../utils/events.js'

/*
  CREATE EVENT — a form on the left, a live preview on the right.

  This is a "controlled form": every input's value lives in React state
  (`form`), and every keystroke updates that state. Because the preview
  reads the same state, it updates as you type — no extra code needed.
*/

const MIN_SEATS = 2
const MAX_SEATS = 12

const EMPTY_FORM = {
  title: '',
  category: 'coffee',
  description: '',
  startAt: toInputValue(inDays(2, 18, 0)),
  durationHours: 2,
  venue: '',
  areaId: DEFAULT_AREA.id,
  coords: { lat: DEFAULT_AREA.lat, lng: DEFAULT_AREA.lng },
  capacity: 5,
  cost: 0,
  joinMode: 'approval',
  guestsAllowed: false,
  meetingNote: '',
}

export default function CreateEvent() {
  const { createEvent } = useEvents()
  const navigate = useNavigate()

  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [isSending, setIsSending] = useState(false)

  // One helper updates any field: setField('title', 'Bowling')
  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    // Editing a field clears its error message straight away.
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  // Choosing an area also moves the map pin to that area.
  function handleAreaChange(areaId) {
    const area = AREAS.find((item) => item.id === areaId)
    setForm((current) => ({ ...current, areaId, coords: { lat: area.lat, lng: area.lng } }))
  }

  // Returns an object of problems, e.g. { title: 'Give your plan a name' }.
  function validate() {
    const problems = {}
    if (form.title.trim().length < 4) problems.title = 'Give your plan a name (at least 4 letters).'
    if (form.description.trim().length < 10) problems.description = 'Say a little about what will happen.'
    if (!form.venue.trim()) problems.venue = 'Name a public place to meet.'
    // An emptied date field gives an "Invalid Date", which isNaN() spots.
    const start = new Date(form.startAt)
    if (isNaN(start) || start <= new Date()) problems.startAt = 'Pick a time in the future.'
    return problems
  }

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()

    const problems = validate()
    setErrors(problems)
    if (Object.keys(problems).length > 0) return

    const start = new Date(form.startAt)
    const end = new Date(start.getTime() + form.durationHours * 60 * 60 * 1000)
    const area = AREAS.find((item) => item.id === form.areaId)

    // The server checks everything again. If it refuses, createEvent shows
    // its message in a toast and returns null, and we stay on the form.
    setIsSending(true)
    const newId = await createEvent({
      title: form.title.trim(),
      category: form.category,
      description: form.description.trim(),
      guidelines: '',
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      venue: form.venue.trim(),
      area: `${area.name}, ${area.city}`,
      coords: form.coords,
      meetingNote: form.meetingNote.trim() || 'The host will share where to meet in the group chat.',
      capacity: form.capacity,
      joinMode: form.joinMode,
      guestsAllowed: form.guestsAllowed,
      cost: Number(form.cost) || 0,
    })
    setIsSending(false)

    if (newId) navigate(`/events/${newId}`)
  }

  return (
    <div className="page create">
      <header className="page__head">
        <p className="label">Host a plan</p>
        <h1 className="page__title">
          What are we <span className="serif">doing?</span>
        </h1>
      </header>

      <div className="create__columns">
        <form className="form" onSubmit={handleSubmit} noValidate>
          {/* ----- what ----- */}
          <fieldset className="form__group">
            <legend className="label">01 — What</legend>

            <div className="field">
              <label htmlFor="title">Name of the plan</label>
              <input
                id="title"
                className="input"
                value={form.title}
                onChange={(event) => setField('title', event.target.value)}
                placeholder="Saturday Night Bowling"
                maxLength={60}
                aria-invalid={Boolean(errors.title)}
              />
              {errors.title && <p className="field__error">{errors.title}</p>}
            </div>

            <div className="field">
              <span id="category-label">Kind of plan</span>
              <div className="chips" role="group" aria-labelledby="category-label">
                {CATEGORIES.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    className={form.category === category.id ? 'chip is-active' : 'chip'}
                    aria-pressed={form.category === category.id}
                    onClick={() => setField('category', category.id)}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="description">What will happen?</label>
              <textarea
                id="description"
                className="textarea"
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
                placeholder="Two games, loser buys the nachos. Beginners welcome."
                maxLength={400}
                aria-invalid={Boolean(errors.description)}
              />
              {errors.description && <p className="field__error">{errors.description}</p>}
            </div>
          </fieldset>

          {/* ----- when and where ----- */}
          <fieldset className="form__group">
            <legend className="label">02 — When and where</legend>

            <div className="form__row">
              <div className="field">
                <label htmlFor="startAt">Starts</label>
                <input
                  id="startAt"
                  type="datetime-local"
                  className="input"
                  value={form.startAt}
                  onChange={(event) => setField('startAt', event.target.value)}
                  aria-invalid={Boolean(errors.startAt)}
                />
                {errors.startAt && <p className="field__error">{errors.startAt}</p>}
              </div>
              <div className="field">
                <label htmlFor="duration">Lasts about</label>
                <select
                  id="duration"
                  className="select"
                  value={form.durationHours}
                  onChange={(event) => setField('durationHours', Number(event.target.value))}
                >
                  <option value={1}>1 hour</option>
                  <option value={1.5}>1.5 hours</option>
                  <option value={2}>2 hours</option>
                  <option value={3}>3 hours</option>
                  <option value={4}>Half a day</option>
                </select>
              </div>
            </div>

            <div className="form__row">
              <div className="field">
                <label htmlFor="venue">Venue</label>
                <input
                  id="venue"
                  className="input"
                  value={form.venue}
                  onChange={(event) => setField('venue', event.target.value)}
                  placeholder="A café, court, park, cinema…"
                  aria-invalid={Boolean(errors.venue)}
                />
                {errors.venue && <p className="field__error">{errors.venue}</p>}
              </div>
              <div className="field">
                <label htmlFor="areaId">Area</label>
                <select
                  id="areaId"
                  className="select"
                  value={form.areaId}
                  onChange={(event) => handleAreaChange(event.target.value)}
                >
                  {AREAS.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.name}, {area.city}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <span>Pin the spot</span>
              <div className="create__map">
                <EventMap center={form.coords} centerIsVenue onPick={(coords) => setField('coords', coords)} />
              </div>
              <p className="field__hint">
                Click the map to move the pin. Public places only — never a home address.
              </p>
            </div>

            <div className="field">
              <label htmlFor="meetingNote">Exactly where to meet</label>
              <input
                id="meetingNote"
                className="input"
                value={form.meetingNote}
                onChange={(event) => setField('meetingNote', event.target.value)}
                placeholder="Third floor, by the shoe counter"
                maxLength={300}
              />
              <p className="field__hint">Only people with a confirmed seat will see this.</p>
            </div>
          </fieldset>

          {/* ----- who ----- */}
          <fieldset className="form__group">
            <legend className="label">03 — Who</legend>

            <div className="form__row">
              <div className="field">
                <span id="seats-label">Seats, including you</span>
                <div className="stepper" role="group" aria-labelledby="seats-label">
                  <button
                    type="button"
                    aria-label="Fewer seats"
                    disabled={form.capacity <= MIN_SEATS}
                    onClick={() => setField('capacity', form.capacity - 1)}
                  >
                    <Minus size={16} />
                  </button>
                  <output aria-live="polite">{form.capacity}</output>
                  <button
                    type="button"
                    aria-label="More seats"
                    disabled={form.capacity >= MAX_SEATS}
                    onClick={() => setField('capacity', form.capacity + 1)}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
              <div className="field">
                <label htmlFor="cost">Rough cost per person (₹)</label>
                <input
                  id="cost"
                  type="number"
                  min="0"
                  step="50"
                  className="input"
                  value={form.cost}
                  onChange={(event) => setField('cost', event.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <span id="join-label">How do people join?</span>
              <div className="options" role="radiogroup" aria-labelledby="join-label">
                <label className={form.joinMode === 'approval' ? 'option is-active' : 'option'}>
                  <input
                    type="radio"
                    name="joinMode"
                    checked={form.joinMode === 'approval'}
                    onChange={() => setField('joinMode', 'approval')}
                  />
                  <strong>I approve each person</strong>
                  <span className="muted">You see who is asking before they get a seat.</span>
                </label>
                <label className={form.joinMode === 'instant' ? 'option is-active' : 'option'}>
                  <input
                    type="radio"
                    name="joinMode"
                    checked={form.joinMode === 'instant'}
                    onChange={() => setField('joinMode', 'instant')}
                  />
                  <strong>Anyone can join instantly</strong>
                  <span className="muted">First come, first seated, until it is full.</span>
                </label>
              </div>
            </div>

            <label className="check">
              <input
                type="checkbox"
                checked={form.guestsAllowed}
                onChange={(event) => setField('guestsAllowed', event.target.checked)}
              />
              People can ask to bring a +1 (each guest takes a seat)
            </label>
          </fieldset>

          <Button type="submit" variant="lime" size="lg" disabled={isSending}>
            Publish plan <ArrowRight />
          </Button>
        </form>

        {/* ----- live preview: reads the same `form` state ----- */}
        <aside className="preview" aria-label="Preview">
          <p className="label muted">Live preview</p>
          <div className="preview__card">
            <div className="preview__art">
              <CategoryArt kind={form.category} tone="ink" />
            </div>
            <p className="label">
              {formatDay(form.startAt)} · {formatTime(form.startAt)}
            </p>
            <h2 className="preview__title">{form.title || 'Your plan’s name'}</h2>
            <p className="muted">{form.venue || 'Venue'}</p>
            <div className="preview__foot label">
              <span>{form.capacity} seats</span>
              <span>{formatCost(Number(form.cost))}</span>
              <span>{form.joinMode === 'instant' ? 'Instant join' : 'Host approves'}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
