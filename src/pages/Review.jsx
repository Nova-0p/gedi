import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, EyeOff } from 'lucide-react'
import Avatar from '../components/ui/Avatar.jsx'
import Button from '../components/ui/Button.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import Stars from '../components/ui/Stars.jsx'
import { useUser } from '../context/UserContext.jsx'
import { useEvents } from '../context/EventsContext.jsx'
import { useEvent } from '../hooks/useEvent.js'
import { REVIEW_TAGS } from '../data/categories.js'
import { canStillReview, getPhase } from '../utils/events.js'

/*
  REVIEW — anonymous ratings after a plan.

  The trust rules, checked here before the form is shown
  (and checked again by the server, which has the final say):
    1. the plan must be over, at most 7 days ago
    2. YOU must have checked in (no-shows cannot review)
    3. you can only rate people who ALSO checked in
    4. one go per plan

  The form state is an object keyed by the person being rated:
    { '<a user id>': { overall: 5, reliability: 4, respect: 5, tags: [], note: '' }, … }
*/

const BLANK = { overall: 0, reliability: 0, respect: 0, tags: [], note: '' }

export default function Review() {
  const { eventId } = useParams()
  const { currentUser, getUser } = useUser()
  const { submitReviews, hasReviewed } = useEvents()
  const { event, status } = useEvent(eventId)
  const [ratings, setRatings] = useState({})
  const [isSending, setIsSending] = useState(false)

  if (!event && status === 'loading') return <p className="loading label">Loading…</p>

  // ----- the rules -----
  if (!event) return <Blocked title="We can't find that plan." />
  if (getPhase(event) !== 'past') return <Blocked title="Ratings open once the plan is over." />
  if (!canStillReview(event)) return <Blocked title="The 7 days to rate this plan are over." />
  if (!event.checkedIn.includes(currentUser.id)) {
    return <Blocked title="Only people who checked in can rate." text="Joining a plan is not the same as showing up." />
  }

  if (hasReviewed(event.id)) {
    return (
      <div className="page page--narrow review">
        <div className="review__done">
          <p className="label">Sent</p>
          <h1 className="page__title">
            Thanks for <span className="serif">showing up.</span>
          </h1>
          <p className="muted">
            Your ratings stay hidden until the other person rates you too, or seven days pass. They will
            only ever see totals — never who said what.
          </p>
          <Button to="/dashboard" variant="lime">
            Back to dashboard
          </Button>
        </div>
      </div>
    )
  }

  // Everyone who checked in, except me.
  const people = event.checkedIn.filter((id) => id !== currentUser.id).map(getUser)

  // Read one person's rating, falling back to an empty one.
  function ratingFor(userId) {
    return ratings[userId] || BLANK
  }

  // Change one field of one person's rating.
  function setRating(userId, field, value) {
    setRatings((current) => ({
      ...current,
      [userId]: { ...ratingFor(userId), [field]: value },
    }))
  }

  function toggleTag(userId, tag) {
    const tags = ratingFor(userId).tags
    setRating(userId, 'tags', tags.includes(tag) ? tags.filter((item) => item !== tag) : [...tags, tag])
  }

  // You do not have to rate everyone — but each rating needs an overall score.
  const completed = people.filter((person) => ratingFor(person.id).overall > 0)

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    setIsSending(true)
    // When it works, hasReviewed() turns true and the "Sent" screen above takes over.
    await submitReviews(
      event.id,
      completed.map((person) => ({ revieweeId: person.id, ...ratingFor(person.id) })),
    )
    setIsSending(false)
  }

  return (
    <div className="page page--narrow review">
      <Link to={`/events/${event.id}`} className="back label">
        <ArrowLeft size={14} /> {event.title}
      </Link>

      <header className="page__head">
        <p className="label">After the plan</p>
        <h1 className="page__title">
          How was <span className="serif">everyone?</span>
        </h1>
        <p className="review__promise">
          <EyeOff size={18} />
          <span>
            Anonymous. People see their average, never who gave which score. Ratings stay hidden until
            they have rated you too.
          </span>
        </p>
      </header>

      <form onSubmit={handleSubmit}>
        <ul className="review__people">
          {people.map((person) => {
            const rating = ratingFor(person.id)
            return (
              <li key={person.id} className="review__person">
                <div className="review__who">
                  <Avatar user={person} size={48} />
                  <div>
                    <strong>{person.name}</strong>
                    <p className="label muted">{person.id === event.hostId ? 'Host' : 'Attendee'}</p>
                  </div>
                </div>

                <div className="review__scores">
                  <label>
                    <span className="label">Overall</span>
                    <Stars
                      value={rating.overall}
                      onChange={(value) => setRating(person.id, 'overall', value)}
                      label={`Overall rating for ${person.name}`}
                    />
                  </label>
                  <label>
                    <span className="label">Reliable</span>
                    <Stars
                      value={rating.reliability}
                      onChange={(value) => setRating(person.id, 'reliability', value)}
                      label={`Reliability of ${person.name}`}
                      size={18}
                    />
                  </label>
                  <label>
                    <span className="label">Respectful</span>
                    <Stars
                      value={rating.respect}
                      onChange={(value) => setRating(person.id, 'respect', value)}
                      label={`Respectfulness of ${person.name}`}
                      size={18}
                    />
                  </label>
                </div>

                <div className="chips" role="group" aria-label={`Tags for ${person.name}`}>
                  {REVIEW_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className={rating.tags.includes(tag) ? 'chip is-active' : 'chip'}
                      aria-pressed={rating.tags.includes(tag)}
                      onClick={() => toggleTag(person.id, tag)}
                    >
                      {tag}
                    </button>
                  ))}
                </div>

                <label className="field">
                  <span className="label">Private note to the moderators (optional)</span>
                  <input
                    className="input"
                    value={rating.note}
                    onChange={(changeEvent) => setRating(person.id, 'note', changeEvent.target.value)}
                    placeholder="Never shown to them"
                    maxLength={200}
                  />
                </label>
              </li>
            )
          })}
        </ul>

        <div className="review__submit">
          <p className="label muted">
            {completed.length} of {people.length} rated
          </p>
          <Button type="submit" variant="lime" size="lg" disabled={completed.length === 0 || isSending}>
            Send ratings
          </Button>
        </div>
        <p className="muted review__safety">
          Something made you feel unsafe? Do not leave it in a star rating — report it from the plan or the
          person’s profile, and a moderator will look into it.
        </p>
      </form>
    </div>
  )
}

function Blocked({ title, text }) {
  return (
    <div className="page page--narrow">
      <EmptyState title={title} text={text}>
        <Button to="/dashboard" variant="lime">
          Back to dashboard
        </Button>
      </EmptyState>
    </div>
  )
}
