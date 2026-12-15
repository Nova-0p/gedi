import { useState } from 'react'
import { CornerDownRight, Flag, Trash2 } from 'lucide-react'
import Avatar from '../ui/Avatar.jsx'
import Button from '../ui/Button.jsx'
import Tag from '../ui/Tag.jsx'
import { useUser } from '../../context/UserContext.jsx'
import { useEvents } from '../../context/EventsContext.jsx'
import { useReport } from '../../hooks/useReport.js'
import { timeAgo } from '../../utils/dates.js'

/*
  The public question-and-answer thread under a plan.

  Comments are stored flat: [{ id, authorId, body, parentId }, …].
  A comment with `parentId: null` is a question; one with a parentId is a
  reply to that question. We rebuild the two-level thread when rendering.
*/
export default function CommentSection({ event }) {
  const { addComment } = useEvents()
  const [draft, setDraft] = useState('')

  const questions = event.comments.filter((comment) => comment.parentId === null)

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault() // stop the browser reloading the page
    const body = draft.trim()
    if (!body) return
    // Clear the box only once the server has saved it, so nothing typed is lost.
    const saved = await addComment(event.id, body)
    if (saved) setDraft('')
  }

  return (
    <section className="comments" aria-labelledby="comments-title">
      <h2 id="comments-title" className="section-title">
        Questions <span className="label muted">{event.comments.length}</span>
      </h2>
      <p className="muted comments__note">
        Anyone signed in can read these. Exact meeting details belong in the group chat.
      </p>

      <form className="comments__form" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="new-comment">
          Ask the host something
        </label>
        <input
          id="new-comment"
          className="input"
          placeholder="Ask the host something…"
          value={draft}
          onChange={(changeEvent) => setDraft(changeEvent.target.value)}
          maxLength={280}
        />
        <Button type="submit" disabled={!draft.trim()}>
          Post
        </Button>
      </form>

      <ul className="comments__list">
        {questions.map((question) => (
          <li key={question.id}>
            <Comment event={event} comment={question} />
            <ul className="comments__replies">
              {event.comments
                .filter((comment) => comment.parentId === question.id)
                .map((reply) => (
                  <li key={reply.id}>
                    <Comment event={event} comment={reply} isReply />
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}

// One comment, with its own small "reply" form.
function Comment({ event, comment, isReply = false }) {
  const { currentUser, getUser } = useUser()
  const { addComment, deleteComment } = useEvents()
  const report = useReport()
  const [isReplying, setIsReplying] = useState(false)
  const [reply, setReply] = useState('')

  const author = getUser(comment.authorId)
  const isMine = comment.authorId === currentUser.id

  async function handleReply(submitEvent) {
    submitEvent.preventDefault()
    if (!reply.trim()) return
    const saved = await addComment(event.id, reply.trim(), comment.id)
    if (saved) {
      setReply('')
      setIsReplying(false)
    }
  }

  return (
    <div className={isReply ? 'comment comment--reply' : 'comment'}>
      <Avatar user={author} size={isReply ? 28 : 36} />
      <div className="comment__body">
        <p className="comment__meta">
          <strong>{author.name}</strong>
          {comment.authorId === event.hostId && <Tag tone="lime">Host</Tag>}
          <span className="label muted">{timeAgo(comment.createdAt)}</span>
        </p>
        {/* React escapes text for us, so HTML typed into a comment shows as plain text */}
        <p>{comment.body}</p>

        <div className="comment__actions label">
          {!isReply && (
            <button type="button" onClick={() => setIsReplying(!isReplying)}>
              <CornerDownRight size={13} /> Reply
            </button>
          )}
          {isMine ? (
            <button type="button" onClick={() => deleteComment(event.id, comment.id)}>
              <Trash2 size={13} /> Delete
            </button>
          ) : (
            <button type="button" onClick={() => report('comment', comment.id, event.id)}>
              <Flag size={13} /> Report
            </button>
          )}
        </div>

        {isReplying && (
          <form className="comments__form" onSubmit={handleReply}>
            <input
              className="input"
              placeholder={`Reply to ${author.name.split(' ')[0]}…`}
              value={reply}
              onChange={(changeEvent) => setReply(changeEvent.target.value)}
              aria-label="Your reply"
              maxLength={280}
              autoFocus
            />
            <Button type="submit" size="sm" disabled={!reply.trim()}>
              Reply
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
