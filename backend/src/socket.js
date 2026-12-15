import { Server } from 'socket.io'
import { COOKIE_NAME, readUserId } from './modules/auth/token.js'
import { Event, hasSeat } from './modules/events/event.model.js'
import { readCookie } from './utils/readCookie.js'

/*
  Live chat, the simple way.

  - Sending a message and loading the history are normal HTTP requests
    (chat.controller.js), so they reuse the same login, validation and
    permission checks as everything else.
  - Socket.IO only PUSHES new messages out. A socket is a connection that stays
    open, so the server can send to the browser without the browser asking.
  - Sockets are grouped in "rooms". Everyone looking at a plan's chat is in the
    room `event:<id>`; sending to that room reaches all of them at once.
*/

let io = null

export function createSocketServer(httpServer) {
  io = new Server(httpServer)

  // Runs once per connection. The browser sends the login cookie with the connection request.
  io.use((socket, next) => {
    const token = readCookie(socket.handshake.headers.cookie, COOKIE_NAME)
    const userId = readUserId(token)
    if (!userId) return next(new Error('UNAUTHENTICATED'))
    socket.data.userId = userId
    next()
  })

  io.on('connection', (socket) => {
    // A personal room, so the server can reach all of this user's open tabs.
    socket.join(`user:${socket.data.userId}`)

    // The browser opened a plan's chat. Only people with a seat may listen in.
    socket.on('chat:join', async (eventId, reply) => {
      try {
        const event = await Event.findById(eventId)
        if (!event || !hasSeat(event, socket.data.userId)) return reply?.({ ok: false })
        socket.join(`event:${eventId}`)
        reply?.({ ok: true })
      } catch {
        // A malformed eventId lands here.
        reply?.({ ok: false })
      }
    })

    socket.on('chat:leave', (eventId) => {
      socket.leave(`event:${eventId}`)
    })
  })

  return io
}

// Sends a new chat message to everyone in the plan's room.
// In the automated tests there is no socket server, so we check that one exists.
export function broadcastMessage(eventId, message) {
  if (!io) return
  io.to(`event:${eventId}`).emit('message:new', { eventId: String(eventId), message })
}

// Someone left a plan: take all their open tabs out of its chat room,
// so they stop receiving its messages.
export function removeFromChatRoom(userId, eventId) {
  if (!io) return
  io.in(`user:${userId}`).socketsLeave(`event:${eventId}`)
}
