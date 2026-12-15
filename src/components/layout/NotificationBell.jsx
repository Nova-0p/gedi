import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useNotifications } from '../../context/NotificationsContext.jsx'
import { timeAgo } from '../../utils/dates.js'

/*
  The bell in the nav bar, with a dropdown list of notifications.
  Opening it fetches the latest ones from the server; closing it marks
  everything as read.
*/
export default function NotificationBell() {
  const { notifications, unreadCount, loadNotifications, markAllRead } = useNotifications()
  const [isOpen, setIsOpen] = useState(false)
  const wrapperRef = useRef(null)

  // Close the dropdown on a click outside it, or on the Escape key.
  useEffect(() => {
    if (!isOpen) return

    function onPointerDown(event) {
      if (!wrapperRef.current.contains(event.target)) setIsOpen(false)
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  function toggle() {
    // When closing, clear the unread dots — the person has now seen them.
    if (isOpen) {
      markAllRead()
    } else {
      loadNotifications()
    }
    setIsOpen(!isOpen)
  }

  return (
    <div className="bell" ref={wrapperRef}>
      <button
        type="button"
        className="bell__button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-label={`Notifications, ${unreadCount} unread`}
      >
        <Bell size={20} />
        {unreadCount > 0 && <span className="bell__dot" />}
      </button>

      {isOpen && (
        <div className="bell__panel">
          <p className="label bell__title">Notifications</p>
          {notifications.length === 0 && <p className="bell__item muted">Nothing yet.</p>}
          <ul>
            {notifications.map((item) => (
              <li key={item.id}>
                <Link to={item.link} onClick={toggle} className={item.read ? 'bell__item' : 'bell__item is-unread'}>
                  <span>{item.text}</span>
                  <span className="label muted">{timeAgo(item.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
