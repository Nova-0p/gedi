// Finds one cookie in a raw "Cookie" header, e.g. "theme=dark; gedi_token=abc".
// Express has cookie-parser for this, but a Socket.IO connection is not an Express
// request, so the socket code reads the header itself with this helper.
export function readCookie(header, name) {
  if (!header) return null

  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return null
}
