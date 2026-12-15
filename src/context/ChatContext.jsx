import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { api } from '../api/client.js'
import { useUser } from './UserContext.jsx'
import { useNotifications } from './NotificationsContext.jsx'

/*
  ChatContext — the group chat of every plan you have a seat in.

  `messages` is an object keyed by the plan's id:
      { '6650c…': [ {id, senderId, body, sentAt}, ... ] }

  How it works:
    - The history is loaded with a normal request (GET /api/events/:id/messages).
    - Sending is a normal request too (POST), so the server checks who you are
      and whether you have a seat, exactly like every other action.
    - A socket (Socket.IO) is a connection that stays open. The server uses it
      to PUSH new messages to everyone looking at the chat ('message:new').
  If the socket drops, nothing is lost: opening the chat loads the history again.
*/

const ChatContext = createContext(null)

export function ChatProvider({ children }) {
  const { currentUser } = useUser()
  const { showToast } = useNotifications()
  const [messages, setMessages] = useState({})

  // useRef keeps a value between renders without causing a re-render.
  const socketRef = useRef(null) // the open connection, while logged in
  const openChatRef = useRef(null) // the chat on screen, so we can re-join it after a reconnect

  const myId = currentUser ? currentUser.id : null

  // Add one message, unless we already have it. The sender gets their own
  // message twice: once from the POST answer and once from the socket.
  function addMessage(eventId, message) {
    setMessages((current) => {
      const list = current[eventId] || []
      if (list.some((item) => item.id === message.id)) return current
      return { ...current, [eventId]: [...list, message] }
    })
  }

  // Connect once while someone is logged in; disconnect when they log out.
  useEffect(() => {
    setMessages({})
    if (!myId) return

    // io() with no address connects to the page's own address, sending the login cookie.
    const socket = io()
    socketRef.current = socket

    // After a dropped connection the server has forgotten our rooms: join the open chat again.
    socket.on('connect', () => {
      if (openChatRef.current) socket.emit('chat:join', openChatRef.current)
    })
    socket.on('message:new', ({ eventId, message }) => addMessage(eventId, message))

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [myId])

  function getMessages(eventId) {
    return messages[eventId] || []
  }

  // GET /api/events/:id/messages — the last 100 messages.
  // We MERGE them with what we already have instead of replacing the list:
  // a message that arrived over the socket while this request was on its way
  // must not disappear again.
  async function loadHistory(eventId) {
    const data = await api(`/events/${eventId}/messages`)
    setMessages((current) => {
      const loadedIds = data.messages.map((message) => message.id)
      const newerOnes = (current[eventId] || []).filter((message) => !loadedIds.includes(message.id))
      const merged = [...data.messages, ...newerOnes]
      merged.sort((a, b) => new Date(a.sentAt) - new Date(b.sentAt))
      return { ...current, [eventId]: merged }
    })
  }

  // A chat appeared on screen: load its history and start listening for new messages.
  async function openConversation(eventId) {
    openChatRef.current = eventId
    socketRef.current?.emit('chat:join', eventId)
    try {
      await loadHistory(eventId)
    } catch (error) {
      showToast(error.message)
    }
  }

  // The chat left the screen: stop listening.
  function closeConversation(eventId) {
    if (openChatRef.current === eventId) openChatRef.current = null
    socketRef.current?.emit('chat:leave', eventId)
  }

  // POST /api/events/:id/messages — returns true when it was sent.
  async function sendMessage(eventId, body) {
    try {
      const data = await api(`/events/${eventId}/messages`, { method: 'POST', body: { body } })
      addMessage(eventId, data.message)
      return true
    } catch (error) {
      showToast(error.message)
      return false
    }
  }

  const value = { getMessages, loadHistory, openConversation, closeConversation, sendMessage }

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

export function useChat() {
  return useContext(ChatContext)
}
