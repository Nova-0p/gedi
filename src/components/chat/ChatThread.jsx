import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import Avatar from '../ui/Avatar.jsx'
import { useUser } from '../../context/UserContext.jsx'
import { useChat } from '../../context/ChatContext.jsx'
import { formatTime } from '../../utils/dates.js'

/*
  One open group chat: the messages and the composer.

  Props
    conversation  { id, readOnly }   (id is the plan's id)
*/
export default function ChatThread({ conversation }) {
  const { currentUser, getUser } = useUser()
  const { getMessages, openConversation, closeConversation, sendMessage } = useChat()
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const bottomRef = useRef(null)

  const messages = getMessages(conversation.id)

  // When this chat opens: load its history and listen for new messages.
  // The cleanup function runs when the chat closes or another one opens.
  useEffect(() => {
    openConversation(conversation.id)
    return () => closeConversation(conversation.id)
    // The chat functions are recreated every render; we only care when the chat changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation.id])

  // Whenever a message arrives, scroll to the bottom.
  useEffect(() => {
    bottomRef.current.scrollIntoView({ block: 'end' })
  }, [messages.length, conversation.id])

  async function handleSubmit(event) {
    event.preventDefault()
    const body = draft.trim()
    if (!body) return

    setIsSending(true)
    const sent = await sendMessage(conversation.id, body)
    setIsSending(false)
    // Keep the text if it failed, so nothing typed is lost.
    if (sent) setDraft('')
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
        <li ref={bottomRef} className="thread__end" />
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
            maxLength={1000}
          />
          <button type="submit" className="composer__send" disabled={!draft.trim() || isSending} aria-label="Send">
            <Send size={18} />
          </button>
        </form>
      )}
    </>
  )
}
