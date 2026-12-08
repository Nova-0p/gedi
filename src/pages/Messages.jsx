import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Lock } from 'lucide-react'
import Avatar from '../components/ui/Avatar.jsx'
import Button from '../components/ui/Button.jsx'
import CategoryArt, { toneFor } from '../components/ui/CategoryArt.jsx'
import ChatThread from '../components/chat/ChatThread.jsx'
import { useUser } from '../context/UserContext.jsx'
import { useEvents } from '../context/EventsContext.jsx'
import { useChat } from '../context/ChatContext.jsx'
import { formatDay, timeAgo } from '../utils/dates.js'
import { getAttendeeIds, getMyRole, getPhase } from '../utils/events.js'

/*
  MESSAGES — a list of conversations and one open thread.

  Which conversations exist is DERIVED, not stored:
    - a group chat for every plan where you hold a seat
    - a direct chat for every accepted request
  So leaving a plan removes its chat automatically — there is nothing to
  keep in sync.

  The URL decides which one is open: /messages/evt-run
*/
export default function Messages() {
  const { conversationId } = useParams()
  const { currentUser, getUser } = useUser()
  const { events } = useEvents()
  const { getMessages, unread, markRead, directChats, answerChatRequest } = useChat()

  // ----- build the list -----
  const groupChats = events
    .filter((event) => ['host', 'confirmed'].includes(getMyRole(event, currentUser.id)))
    .map((event) => ({
      id: event.id,
      kind: 'group',
      title: event.title,
      subtitle: `${formatDay(event.startAt)} · ${getAttendeeIds(event).length} people`,
      memberIds: getAttendeeIds(event),
      event,
      readOnly: getPhase(event) === 'cancelled',
    }))

  const personalChats = directChats
    .filter((chat) => chat.status === 'accepted')
    .map((chat) => {
      const person = getUser(chat.withUserId)
      return {
        id: chat.id,
        kind: 'direct',
        title: person.name,
        subtitle: `Met at ${chat.sharedEvent}`,
        memberIds: [currentUser.id, person.id],
        person,
        readOnly: false,
      }
    })

  // Most recently active first.
  const conversations = [...groupChats, ...personalChats].sort(
    (a, b) => lastActivity(getMessages(b.id)) - lastActivity(getMessages(a.id)),
  )
  const requests = directChats.filter((chat) => chat.status === 'request')
  const open = conversations.find((conversation) => conversation.id === conversationId)

  // Opening a conversation clears its unread count.
  useEffect(() => {
    if (open) markRead(open.id)
    // markRead is recreated each render; we only care when the open chat changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id])

  return (
    // On phones the class decides whether the list or the thread is showing.
    <div className={open ? 'messages has-open' : 'messages'}>
      {/* ---------- conversation list ---------- */}
      <aside className="messages__list" aria-label="Conversations" data-lenis-prevent>
        <h1 className="messages__title">Messages</h1>

        {requests.map((chat) => {
          const person = getUser(chat.withUserId)
          return (
            <div key={chat.id} className="chat-request">
              <Avatar user={person} size={36} />
              <p>
                <strong>{person.name}</strong> would like to message you.
                <span className="label muted">You both went to {chat.sharedEvent}</span>
              </p>
              <div className="chat-request__actions">
                <Button size="sm" variant="lime" onClick={() => answerChatRequest(chat.id, true)}>
                  Accept
                </Button>
                <Button size="sm" variant="ghost" onClick={() => answerChatRequest(chat.id, false)}>
                  Ignore
                </Button>
              </div>
            </div>
          )
        })}

        <ul>
          {conversations.map((conversation) => {
            const messages = getMessages(conversation.id)
            const last = messages[messages.length - 1]
            const unreadCount = unread[conversation.id] || 0

            return (
              <li key={conversation.id}>
                <Link
                  to={`/messages/${conversation.id}`}
                  className={conversation.id === conversationId ? 'convo is-open' : 'convo'}
                >
                  {conversation.kind === 'group' ? (
                    <span className="convo__art">
                      <CategoryArt
                        kind={conversation.event.art || conversation.event.category}
                        tone={toneFor(conversation.id)}
                      />
                    </span>
                  ) : (
                    <Avatar user={conversation.person} size={44} />
                  )}
                  <span className="convo__text">
                    <strong>{conversation.title}</strong>
                    <span className="muted">{last ? last.body : 'No messages yet — say hello.'}</span>
                  </span>
                  <span className="convo__meta">
                    {last && <span className="label muted">{timeAgo(last.sentAt)}</span>}
                    {unreadCount > 0 && <span className="nav__badge">{unreadCount}</span>}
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
              {open.kind === 'group' ? (
                <Button to={`/events/${open.id}`} variant="line" size="sm">
                  View plan
                </Button>
              ) : (
                <Button to={`/profile/${open.person.id}`} variant="line" size="sm">
                  Profile
                </Button>
              )}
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
