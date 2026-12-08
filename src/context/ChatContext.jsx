import { createContext, useContext, useState } from 'react'
import { CANNED_REPLIES, DIRECT_CHATS, INITIAL_UNREAD, MESSAGES } from '../data/messages.js'
import { useUser } from './UserContext.jsx'
import { makeId } from '../utils/events.js'

/*
  ChatContext — messages for every conversation.

  `messages` is an object keyed by conversation id:
      { 'evt-run': [ {id, senderId, body, sentAt}, ... ], 'dm-tara': [...] }

  A group chat's id is simply its event id. That means "who may read this
  chat?" is answered by the event's member list — the chat keeps no
  separate list that could drift out of date.

  Later, Socket.IO replaces the fake replies below: sendMessage() will emit
  `message:send`, and incoming `message:new` events will append to state.
*/

const ChatContext = createContext(null)

export function ChatProvider({ children }) {
  const { currentUser } = useUser()

  const [messages, setMessages] = useState(MESSAGES)
  const [unread, setUnread] = useState(INITIAL_UNREAD)
  const [directChats, setDirectChats] = useState(DIRECT_CHATS)
  // Who is "typing…" in each conversation, e.g. { 'evt-run': 'u-dev' }
  const [typing, setTyping] = useState({})

  const totalUnread = Object.values(unread).reduce((sum, count) => sum + count, 0)

  function getMessages(conversationId) {
    return messages[conversationId] || []
  }

  function appendMessage(conversationId, senderId, body) {
    const message = { id: makeId('m'), senderId, body, sentAt: new Date().toISOString() }
    setMessages((current) => ({
      ...current,
      [conversationId]: [...(current[conversationId] || []), message],
    }))
  }

  /**
   * Send a message as the signed-in user.
   * `otherMemberIds` are the other people in the conversation; one of them
   * "replies" a moment later so the demo feels live.
   */
  function sendMessage(conversationId, body, otherMemberIds = []) {
    appendMessage(conversationId, currentUser.id, body)
    if (otherMemberIds.length === 0) return

    // DEMO ONLY: fake a reply. Show "typing…" first, then the message.
    const replierId = pickRandom(otherMemberIds)
    setTimeout(() => {
      setTyping((current) => ({ ...current, [conversationId]: replierId }))
    }, 900)
    setTimeout(() => {
      setTyping((current) => ({ ...current, [conversationId]: null }))
      appendMessage(conversationId, replierId, pickRandom(CANNED_REPLIES))
    }, 2800)
  }

  function markRead(conversationId) {
    setUnread((current) => ({ ...current, [conversationId]: 0 }))
  }

  // Accept or ignore a request to start a direct chat.
  function answerChatRequest(chatId, accept) {
    if (accept) {
      setDirectChats((current) =>
        current.map((chat) => (chat.id === chatId ? { ...chat, status: 'accepted' } : chat)),
      )
    } else {
      setDirectChats((current) => current.filter((chat) => chat.id !== chatId))
    }
  }

  const value = {
    getMessages,
    sendMessage,
    unread,
    totalUnread,
    markRead,
    directChats,
    answerChatRequest,
    typing,
  }

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

export function useChat() {
  return useContext(ChatContext)
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}
