let pendingToken = ''

/** Keep email credentials in memory only; remove the fragment before loading other pages. */
export function captureTicketAccessToken() {
  if (!/^\/service-ticket\/track(?:\/|$)/.test(window.location.pathname)) return
  const fragment = new URLSearchParams(window.location.hash.slice(1))
  if (!fragment.has('access') && !fragment.has('token')) return
  const candidate = fragment.get('access') || fragment.get('token') || ''
  pendingToken = candidate.length <= 256 ? candidate : ''
  window.history.replaceState(
    window.history.state,
    '',
    window.location.pathname + window.location.search,
  )
}

export function pendingTicketAccessToken() {
  return pendingToken
}
export function clearTicketAccessToken() {
  pendingToken = ''
}
