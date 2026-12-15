import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../api/client.js'
import { useUser } from './UserContext.jsx'
import { makeId } from '../utils/events.js'

/*
  NotificationsContext — two kinds of feedback:

  1. Notifications: they stay in the bell until you read them.
     ("Kabir approved your request.") The SERVER creates them when something
     happens to your plans; we load them when you log in and whenever the bell opens.
  2. Toasts: a short message at the bottom of the screen that
     disappears by itself. ("Comment posted.") These are frontend-only.
*/

const NotificationsContext = createContext(null)

const TOAST_LIFETIME_MS = 3200

export function NotificationsProvider({ children }) {
  const { currentUser } = useUser()
  const [notifications, setNotifications] = useState([])
  const [toasts, setToasts] = useState([])

  const myId = currentUser ? currentUser.id : null
  const unreadCount = notifications.filter((item) => !item.read).length

  // GET /api/notifications — your latest 50, newest first.
  async function loadNotifications() {
    try {
      const data = await api('/notifications')
      setNotifications(data.notifications)
    } catch {
      // Not critical: the bell simply keeps what it had.
    }
  }

  // Load the bell when someone logs in; empty it when they log out.
  useEffect(() => {
    if (myId) {
      loadNotifications()
    } else {
      setNotifications([])
    }
    // loadNotifications is recreated every render; we only care when the user changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myId])

  // PATCH /api/notifications/read-all
  async function markAllRead() {
    if (unreadCount === 0) return
    setNotifications((current) => current.map((item) => ({ ...item, read: true })))
    try {
      await api('/notifications/read-all', { method: 'PATCH' })
    } catch {
      // If it failed, they show as unread again next time the bell loads.
    }
  }

  function showToast(text) {
    const id = makeId('toast')
    setToasts((current) => [...current, { id, text }])

    // Remove this toast again after a few seconds.
    setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, TOAST_LIFETIME_MS)
  }

  const value = { notifications, unreadCount, loadNotifications, markAllRead, toasts, showToast }

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}

export function useNotifications() {
  return useContext(NotificationsContext)
}
