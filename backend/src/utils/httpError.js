// Creates an error that knows which HTTP status and error code to send.
//
// Controllers write:   throw httpError(404, 'NOT_FOUND', 'Plan not found.')
// and the error handler (middleware/errors.js) turns it into:
//   404 { "error": { "code": "NOT_FOUND", "message": "Plan not found." } }
export function httpError(status, code, message) {
  const error = new Error(message)
  error.status = status
  error.code = code
  return error
}
