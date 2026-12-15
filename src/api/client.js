// Every call to the backend goes through this one function.
//
//   const data = await api('/events/mine')
//   const data = await api('/events', { method: 'POST', body: { title: '…' } })
//
// The URL is relative ("/api/…"), so it goes to the same address as the page.
// Same-address requests send the login cookie automatically.
// If the server answers with an error, this throws an Error whose `message`
// is the server's friendly text, ready to show in a toast.
export async function api(path, { method = 'GET', body } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

  // 204 means "worked, nothing to send back".
  const data = response.status === 204 ? null : await response.json().catch(() => null)

  if (!response.ok) {
    const error = new Error(data?.error?.message || 'Something went wrong. Please try again.')
    error.code = data?.error?.code
    error.status = response.status
    throw error
  }
  return data
}
