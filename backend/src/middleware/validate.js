import { z } from 'zod'
import { httpError } from '../utils/httpError.js'

// A MongoDB ObjectId sent as text: 24 hexadecimal characters, e.g. "6650c1f2a9b3e4d5c6b7a8f9".
// Used in schemas wherever the body names another document (a comment, a person…).
export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Not a valid ID.')

// validate({ body: schema, query: schema, params: schema })
//
// Checks each part of the request with a zod schema. Valid, cleaned-up values
// (trimmed strings, numbers instead of text…) go in req.valid.body, req.valid.query
// and req.valid.params. Unknown fields are dropped, so a controller only ever
// sees the fields its schema lists.
// (Express 5 does not let us overwrite req.query, so we never write back into req.)
export function validate(schemas) {
  return (req, res, next) => {
    req.valid = {}
    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue

      const result = schemas[part].safeParse(req[part] ?? {})
      if (!result.success) {
        // Report the first problem only, e.g. "capacity: Too big: expected number to be <=12".
        const issue = result.error.issues[0]
        const where = issue.path.join('.')
        const message = where ? `${where}: ${issue.message}` : issue.message
        return next(httpError(400, 'VALIDATION_ERROR', message))
      }
      req.valid[part] = result.data
    }
    next()
  }
}
