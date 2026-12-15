import http from 'node:http'
import { env } from './config/env.js'
import { connectDatabase, disconnectDatabase } from './config/db.js'
import { app } from './app.js'
import { createSocketServer } from './socket.js'

// Starts everything, in order:
// 1. connect to MongoDB (no point answering requests without data)
// 2. create the HTTP server from the Express app
// 3. attach Socket.IO to the same server, for live chat
// 4. start listening

try {
  await connectDatabase(env.MONGODB_URI)
  console.log('Connected to MongoDB')
} catch (error) {
  console.error('Could not connect to MongoDB. Check MONGODB_URI in backend/.env.')
  console.error(`Reason: ${error.message}`)
  process.exit(1)
}

const server = http.createServer(app)
const io = createSocketServer(server)

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${env.PORT} is already in use. Stop the other server, or set another PORT in .env.`)
  } else {
    console.error(error)
  }
  process.exit(1)
})

server.listen(env.PORT, () => {
  console.log(`Gedi API listening on http://localhost:${env.PORT}/api`)
})

// Ctrl+C (SIGINT) or the host stopping the app (SIGTERM): close things tidily.
async function shutDown() {
  console.log('Shutting down…')
  await io.close() // also closes the HTTP server
  await disconnectDatabase()
  process.exit(0)
}

process.on('SIGINT', shutDown)
process.on('SIGTERM', shutDown)
