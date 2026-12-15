import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Lock } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import CategoryArt, { toneFor } from '../components/ui/CategoryArt.jsx'
import ChatThread from '../components/chat/ChatThread.jsx'
import { useUser } from '../context/UserContext.jsx'
import { useEvents } from '../context/EventsContext.jsx'
import { useChat } from '../context/ChatContext.jsx'
import { formatDay, timeAgo } from '../utils/dates.js'
import { getAttendeeIds, getMyRole, getPhase } from '../utils/events.js'

/*
  MESSAGES — a list of group chats and one open thread.

  Which chats exist is DERIVED, not stored: there is a group chat for every
  plan where you hold a seat. So leaving a plan removes its chat
  automatically — there is nothing to keep in sync.

  The URL decides which one is open: /messages/<plan id>
*/
export default function Messages() {
  const { conversationId } = useParams()
  const { currentUser } = useUser()
  const { events, loadMyEvents } = useEvents()
  const { getMessages, loadHistory } = useChat()
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'

  // Load my plans from the server when the page opens.
  useEffect(() => {
    loadMyEvents()
      .then(() => setStatus('ready'))
      .catch(() => setStatus('error'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ----- build the list -----
  const conversations = events
    .filter((event) => ['host', 'confirmed'].includes(getMyRole(event, currentUser.id)))
    .map((event) => ({
      id: event.id,
      title: event.title,
      subtitle: `${formatDay(event.startAt)} · ${getAttendeeIds(event).length} people`,
      event,
      readOnly: getPhase(event) === 'cancelled',
    }))
    // Most recently active first.
    .sort((a, b) => lastActivity(getMessages(b.id)) - lastActivity(getMessages(a.id)))

  const open = conversations.find((conversation) => conversation.id === conversationId)

  // Load each chat's history once, so the list can show its latest message.
  // `chatIds` is a string, so this only runs again when the set of chats changes.
  const chatIds = conversations.map((conversation) => conversation.id).sort().join(',')
  useEffect(() => {
    if (!chatIds) return
    for (const id of chatIds.split(',')) {
      loadHistory(id).catch(() => {}) // just a preview; the open chat shows any error
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatIds])

  return (
    // On phones the class decides whether the list or the thread is showing.
    <div className={open ? 'messages has-open' : 'messages'}>
      {/* ---------- conversation list ---------- */}
      <aside className="messages__list" aria-label="Conversations" data-lenis-prevent>
        <h1 className="messages__title">Messages</h1>

        {status === 'loading' && conversations.length === 0 && <p className="label muted">Loading…</p>}
        {status === 'error' && <p className="field__error">Could not load your chats. Try reloading the page.</p>}

        <ul>
          {conversations.map((conversation) => {
            const messages = getMessages(conversation.id)
            const last = messages[messages.length - 1]

            return (
              <li key={conversation.id}>
                <Link
                  to={`/messages/${conversation.id}`}
                  className={conversation.id === conversationId ? 'convo is-open' : 'convo'}
                >
                  <span className="convo__art">
                    <CategoryArt
                      kind={conversation.event.art || conversation.event.category}
                      tone={toneFor(conversation.id)}
                    />
                  </span>
                  <span className="convo__text">
                    <strong>{conversation.title}</strong>
                    <span className="muted">{last ? last.body : 'No messages yet — say hello.'}</span>
                  </span>
                  <span className="convo__meta">
                    {last && <span className="label muted">{timeAgo(last.sentAt)}</span>}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>

        <p className="messages__privacy label muted">
          <Lock size={12} /> Chats open when you get a seat. Nobody sees your phone number.
        </p>
      </aside>

      {/* ---------- open thread ---------- */}
      <section className="messages__thread" aria-label="Conversation">
        {open ? (
          <>
            <header className="thread-head">
              <Link to="/messages" className="thread-head__back" aria-label="Back to conversations">
                <ArrowLeft size={18} />
              </Link>
              <div>
                <h2>{open.title}</h2>
                <p className="label muted">{open.subtitle}</p>
              </div>
              <Button to={`/events/${open.id}`} variant="line" size="sm">
                View plan
              </Button>
            </header>
            <ChatThread conversation={open} />
          </>
        ) : (
          <div className="messages__empty">
            <p className="serif">Pick a conversation.</p>
            <p className="muted">Group chats appear here as soon as you have a seat in a plan.</p>
          </div>
        )}
      </section>
    </div>
  )
}

// The time of the newest message, as a number we can sort by.
function lastActivity(messages) {
  if (messages.length === 0) return 0
  return new Date(messages[messages.length - 1].sentAt).getTime()
}
