// The last two stops for every request.
//
// notFound      runs when no route matched.
// errorHandler  runs when anything threw an error (Express 5 also catches errors
//               thrown inside async functions and sends them here).
//
// Both answer in the one error shape the frontend understands:
//   { "error": { "code": "NOT_FOUND", "message": "..." } }

export function notFound(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'There is nothing at this address.' } })
}

// Express recognises an error handler by its four parameters, so `next` must stay
// in the list even though we never call it.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // 1. Errors we made on purpose with httpError(): send them as they are.
  if (err.status && err.code) {
    return sendError(res, err.status, err.code, err.message)
  }

  // 2. The body was not valid JSON (express.json could not read it).
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'VALIDATION_ERROR', 'The request body is not valid JSON.')
  }

  // 3. The body was bigger than the 100 kb we accept.
  if (err.type === 'entity.too.large') {
    return sendError(res, 400, 'VALIDATION_ERROR', 'The request body is too large.')
  }

  // 4. Any other problem reading the body (an unsupported character set…).
  //    express.json marks these with a `type` and a 4xx `status`.
  if (err.type && err.status >= 400 && err.status < 500) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'The request body could not be read.')
  }

  // 5. A malformed ID in the URL, like /api/events/abc. Mongoose cannot turn "abc"
  //    into an ObjectId, so whatever was asked for cannot exist.
  if (err.name === 'CastError') {
    return sendError(res, 404, 'NOT_FOUND', 'Not found.')
  }

  // 6. Mongoose rejected a document. Our zod schemas should catch bad input first;
  //    this is a safety net.
  if (err.name === 'ValidationError') {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Some of the data is not valid.')
  }

  // 7. Anything else is a bug. Log the details for us, but never send them to the
  //    browser: a stack trace can reveal how the server works.
  console.error(err)
  sendError(res, 500, 'SERVER_ERROR', 'Something went wrong on our side. Please try again.')
}

function sendError(res, status, code, message) {
  res.status(status).json({ error: { code, message } })
}
