import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { BadgeCheck, Ban, Flag, Pencil } from 'lucide-react'
import Avatar from '../components/ui/Avatar.jsx'
import Button from '../components/ui/Button.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import Stars from '../components/ui/Stars.jsx'
import Tag from '../components/ui/Tag.jsx'
import EventCard from '../components/events/EventCard.jsx'
import { useUser } from '../context/UserContext.jsx'
import { useEvents } from '../context/EventsContext.jsx'
import { useNotifications } from '../context/NotificationsContext.jsx'
import { INTERESTS } from '../data/categories.js'
import { getPhase } from '../utils/events.js'

// A score is only shown once this many different people have rated someone.
const MIN_REVIEWERS = 3

/*
  PROFILE — one page for two cases:
    /profile        → your own profile (with an Edit button)
    /profile/u-tara → someone else's (with Report and Block)

  Notice there is no email or phone number anywhere: a public profile only
  holds what its owner chose to show.
*/
export default function Profile() {
  const { userId } = useParams()
  const { currentUser, getUser } = useUser()
  const { events } = useEvents()
  const { showToast } = useNotifications()
  const [isEditing, setIsEditing] = useState(false)

  const user = userId ? getUser(userId) : currentUser

  if (!user) {
    return (
      <div className="page page--narrow">
        <EmptyState title="Nobody here by that name.">
          <Button to="/discover" variant="lime">
            Back to the map
          </Button>
        </EmptyState>
      </div>
    )
  }

  const isMe = user.id === currentUser.id
  const hosting = events.filter((event) => event.hostId === user.id && getPhase(event) === 'upcoming')

  return (
    <div className="page profile">
      <header className="profile__head">
        <Avatar user={user} size={112} />
        <div>
          <p className="label muted">
            @{user.handle} · on गedi since {user.joined}
          </p>
          <h1 className="page__title">
            {user.name}
            {user.verified && <BadgeCheck className="profile__check" aria-label="Email verified" />}
          </h1>
          <p className="profile__line">
            {user.occupation} · {user.area}
          </p>
        </div>
        <div className="profile__actions">
          {isMe ? (
            <Button variant="line" onClick={() => setIsEditing(!isEditing)}>
              <Pencil /> {isEditing ? 'Close editor' : 'Edit profile'}
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => showToast('Reported. A moderator will take a look.')}>
                <Flag /> Report
              </Button>
              <Button variant="ghost" size="sm" onClick={() => showToast(`${user.name.split(' ')[0]} is blocked.`)}>
                <Ban /> Block
              </Button>
            </>
          )}
        </div>
      </header>

      {isMe && isEditing && <ProfileEditor user={user} onDone={() => setIsEditing(false)} />}

      <div className="profile__columns">
        <section className="profile__about">
          <p className="profile__bio">{user.bio}</p>

          <h2 className="section-title">Into</h2>
          <ul className="chips">
            {user.interests.map((interest) => (
              <li key={interest}>
                <Tag>{interest}</Tag>
              </li>
            ))}
          </ul>

          <h2 className="section-title">
            Hosting next <span className="label muted">{hosting.length}</span>
          </h2>
          {hosting.length > 0 ? (
            <ul className="dashboard__list">
              {hosting.map((event) => (
                <li key={event.id}>
                  <EventCard event={event} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Nothing on the calendar right now.</p>
          )}
        </section>

        <aside className="profile__side">
          <ReputationBlock user={user} />
          <dl className="profile__counts">
            <div>
              <dd>{user.attended}</dd>
              <dt className="label">plans attended</dt>
            </div>
            <div>
              <dd>{user.hosted}</dd>
              <dt className="label">plans hosted</dt>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  )
}

// ---------- The public rating: an average, never individual reviews ----------

function ReputationBlock({ user }) {
  const { average, count, tags } = user.reputation

  if (count < MIN_REVIEWERS) {
    return (
      <div className="reputation">
        <p className="label">Reputation</p>
        <p className="reputation__none">Not enough reviews yet.</p>
        <p className="muted">
          A score appears once {MIN_REVIEWERS} different people who actually attended have rated them.
        </p>
      </div>
    )
  }

  return (
    <div className="reputation">
      <p className="label">Reputation</p>
      <p className="reputation__score">
        {average.toFixed(1)}
        <Stars value={average} size={20} />
      </p>
      <p className="muted">From {count} people who checked in at the same plan. Reviewers are never shown.</p>
      <ul className="chips">
        {tags.map((tag) => (
          <li key={tag}>
            <Tag tone="lime">{tag}</Tag>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------- Edit your own profile ----------

function ProfileEditor({ user, onDone }) {
  const { updateProfile } = useUser()
  const { showToast } = useNotifications()

  // Start the form with a copy of the current values.
  const [name, setName] = useState(user.name)
  const [occupation, setOccupation] = useState(user.occupation)
  const [bio, setBio] = useState(user.bio)
  const [interests, setInterests] = useState(user.interests)

  // Add the interest if it is missing, remove it if it is there.
  function toggleInterest(interest) {
    setInterests((current) =>
      current.includes(interest) ? current.filter((item) => item !== interest) : [...current, interest],
    )
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!name.trim()) return
    updateProfile({ name: name.trim(), occupation: occupation.trim(), bio: bio.trim(), interests })
    showToast('Profile saved.')
    onDone()
  }

  return (
    <form className="form editor" onSubmit={handleSubmit}>
      <div className="form__row">
        <div className="field">
          <label htmlFor="name">Display name</label>
          <input id="name" className="input" value={name} onChange={(event) => setName(event.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="occupation">What you do (optional)</label>
          <input
            id="occupation"
            className="input"
            value={occupation}
            onChange={(event) => setOccupation(event.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="bio">Bio</label>
        <textarea
          id="bio"
          className="textarea"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          maxLength={200}
        />
      </div>
      <div className="field">
        <span id="interests-label">Into</span>
        <div className="chips" role="group" aria-labelledby="interests-label">
          {INTERESTS.map((interest) => (
            <button
              key={interest}
              type="button"
              className={interests.includes(interest) ? 'chip is-active' : 'chip'}
              aria-pressed={interests.includes(interest)}
              onClick={() => toggleInterest(interest)}
            >
              {interest}
            </button>
          ))}
        </div>
      </div>
      <div className="editor__actions">
        <Button type="submit" variant="lime">
          Save changes
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
