import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import Avatar from '../ui/Avatar.jsx'
import { useUser } from '../../context/UserContext.jsx'
import { useChat } from '../../context/ChatContext.jsx'
import { formatTime } from '../../utils/dates.js'

/*
  One open conversation: the messages, a "typing…" line and the composer.

  Props
    conversation  { id, memberIds, readOnly }
*/
export default function ChatThread({ conversation }) {
  const { currentUser, getUser } = useUser()
  const { getMessages, sendMessage, typing } = useChat()
  const [draft, setDraft] = useState('')
  const bottomRef = useRef(null)

  const messages = getMessages(conversation.id)
  const typingUser = typing[conversation.id] ? getUser(typing[conversation.id]) : null
  const others = conversation.memberIds.filter((id) => id !== currentUser.id)

  // Whenever a message arrives (or someone starts typing), scroll to the bottom.
  useEffect(() => {
    bottomRef.current.scrollIntoView({ block: 'end' })
  }, [messages.length, typingUser, conversation.id])

  function handleSubmit(event) {
    event.preventDefault()
    const body = draft.trim()
    if (!body) return
    sendMessage(conversation.id, body, others)
    setDraft('')
  }

  return (
    <>
      {/* data-lenis-prevent: this box scrolls on its own */}
      <ol className="thread" data-lenis-prevent>
        {messages.map((message, index) => {
          const sender = getUser(message.senderId)
          const isMine = message.senderId === currentUser.id
          // Only show the name and avatar on the first message of a run.
          const startsRun = index === 0 || messages[index - 1].senderId !== message.senderId

          return (
            <li key={message.id} className={isMine ? 'bubble bubble--mine' : 'bubble'}>
              {!isMine && (startsRun ? <Avatar user={sender} size={28} /> : <span className="bubble__spacer" />)}
              <div>
                {startsRun && !isMine && <p className="bubble__name label">{sender.name.split(' ')[0]}</p>}
                <p className="bubble__text">{message.body}</p>
                <time className="bubble__time label">{formatTime(message.sentAt)}</time>
              </div>
            </li>
          )
        })}
        <li ref={bottomRef} className="thread__end" aria-live="polite">
          {typingUser && <span className="label muted">{typingUser.name.split(' ')[0]} is typing…</span>}
        </li>
      </ol>

      {conversation.readOnly ? (
        <p className="composer composer--closed label muted">This chat is closed.</p>
      ) : (
        <form className="composer" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="message">
            Message
          </label>
          <input
            id="message"
            className="input"
            placeholder="Message the group…"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            autoComplete="off"
            maxLength={500}
          />
          <button type="submit" className="composer__send" disabled={!draft.trim()} aria-label="Send">
            <Send size={18} />
          </button>
        </form>
      )}
    </>
  )
}
