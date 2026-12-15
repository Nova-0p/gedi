import path from 'node:path'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import { env } from './config/env.js'
import { errorHandler, notFound } from './middleware/errors.js'
import apiRoutes from './routes.js'

// Builds the Express app. It does NOT start listening: server.js does that.
// Keeping them apart lets the automated tests use the app without starting a server.
export const app = express()

const isProduction = env.NODE_ENV === 'production'

if (isProduction) {
  // Hosting services put a proxy in front of the app. This tells Express to
  // trust it, which secure cookies and per-IP rate limiting both need.
  app.set('trust proxy', 1)
}

// Safe HTTP headers in one line. The Content Security Policy is switched off
// because its default blocks the map's tiles; a proper policy is an after-v1 task.
app.use(helmet({ contentSecurityPolicy: false }))

// One line per request in the terminal: "GET /api/health 200 3 ms".
// In production we log the path without the query string, so the
// coordinates people search from (?lat=…&lng=…) are never written to the logs.
if (isProduction) {
  morgan.token('path-only', (req) => req.originalUrl.split('?')[0])
  app.use(morgan(':method :path-only :status :response-time ms'))
} else if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'))
}

app.use(express.json({ limit: '100kb' })) // read JSON bodies into req.body
app.use(cookieParser()) // read cookies into req.cookies

app.use('/api', apiRoutes)
app.use('/api', notFound) // an /api address that no route matched

// In production this one server also hands out the built React app (gedi/dist),
// so the browser only ever talks to one address.
if (isProduction) {
  const distPath = path.join(import.meta.dirname, '../../dist')
  app.use(express.static(distPath))
  // Any other GET gets index.html, so React Router can show the right page.
  app.use((req, res, next) => {
    if (req.method === 'GET') return res.sendFile(path.join(distPath, 'index.html'))
    next()
  })
}

app.use(notFound)
app.use(errorHandler) // must be last
