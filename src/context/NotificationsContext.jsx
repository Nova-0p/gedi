import { createContext, useContext, useState } from 'react'
import { NOTIFICATIONS } from '../data/notifications.js'
import { makeId } from '../utils/events.js'

/*
  NotificationsContext — two kinds of feedback:

  1. Notifications: they stay in the bell until you read them.
     ("Kabir approved your request.")
  2. Toasts: a short message at the bottom of the screen that
     disappears by itself. ("Comment posted.")
*/

const NotificationsContext = createContext(null)

const TOAST_LIFETIME_MS = 3200

export function NotificationsProvider({ children }) {
  const [notifications, setNotifications] = useState(NOTIFICATIONS)
  const [toasts, setToasts] = useState([])

  const unreadCount = notifications.filter((item) => !item.read).length

  function addNotification(text, link) {
    const notification = {
      id: makeId('ntf'),
      text,
      link,
      createdAt: new Date().toISOString(),
      read: false,
    }
    // Newest first.
    setNotifications((current) => [notification, ...current])
  }

  function markAllRead() {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })))
  }

  function showToast(text) {
    const id = makeId('toast')
    setToasts((current) => [...current, { id, text }])

    // Remove this toast again after a few seconds.
    setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, TOAST_LIFETIME_MS)
  }

  const value = { notifications, unreadCount, addNotification, markAllRead, toasts, showToast }

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}

export function useNotifications() {
  return useContext(NotificationsContext)
}
