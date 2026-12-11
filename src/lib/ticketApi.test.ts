import { afterEach, describe, expect, it, vi } from 'vitest'
import { emptyTicketDraft } from '@/data/serviceTicket'
import { ticketApi, ticketCommandKeys, TicketApiError } from './ticketApi'
import {
  captureTicketAccessToken,
  clearTicketAccessToken,
  pendingTicketAccessToken,
} from './ticketAccess'
import { notifyAdminUnauthorized } from './adminAuth'

vi.mock('./adminAuth', () => ({
  notifyAdminUnauthorized: vi.fn(),
  requireAdminCsrfToken: vi.fn(async () => 'admin-csrf'),
}))
afterEach(() => {
  clearTicketAccessToken()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})
const ok = (value: unknown) =>
  new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } })

describe('Ticket command retries and private HTTP transport', () => {
  it('reuses a command only for the same payload and selected File objects', () => {
    const key = ticketCommandKeys(),
      first = new File(['one'], 'camera.png', { type: 'image/png' }),
      replacement = new File(['two'], 'camera.png', { type: 'image/png' })
    const original = key({ body: 'A' }, [first])
    expect(original).toMatch(/^[a-f0-9]{48}$/)
    expect(key({ body: 'A' }, [first])).toBe(original)
    const changed = key({ body: 'B' }, [first])
    expect(changed).not.toBe(original)
    expect(key({ body: 'B' }, [replacement])).not.toBe(changed)
    expect(ticketCommandKeys()({ body: 'A' }, [first])).not.toBe(original)
  })
  it('submits original files as multipart, leaves boundary to browser and sends mutation CSRF', async () => {
    const fetch = vi.fn(async () => ok({ reference: 'ST-2026-000001', notification: 'disabled' }))
    vi.stubGlobal('fetch', fetch)
    const file = new File(['image'], 'camera.webp', { type: 'image/webp' })
    await ticketApi.intake({ ...emptyTicketDraft, name: 'QA' }, [file], 'request-key', 'anon-csrf')
    const [path, options] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe('/api/service-ticket/intake')
    expect(options).toMatchObject({
      method: 'POST',
      credentials: 'same-origin',
      redirect: 'error',
      cache: 'no-store',
    })
    expect(options.headers).toEqual({ 'X-ESI-CSRF': 'anon-csrf' })
    const form = options.body as FormData
    expect(JSON.parse(String(form.get('payload')))).toMatchObject({
      name: 'QA',
      requestKey: 'request-key',
    })
    expect((form.get('images[]') as File).name).toBe('camera.webp')
    expect(await (form.get('images[]') as File).text()).toBe('image')
  })
  it('uses no access credential in GET or URL and exchanges it only in an explicit POST', async () => {
    const fetch = vi.fn(async () => ok({ authenticated: false, csrfToken: 'csrf' }))
    vi.stubGlobal('fetch', fetch)
    await ticketApi.session('ST-2026-000001')
    await ticketApi.access('fixture-secret', 'csrf')
    expect(fetch.mock.calls[0]).toMatchObject([
      '/api/service-ticket/customer/ST-2026-000001/session',
      { method: 'GET' },
    ])
    expect(fetch.mock.calls[1]).toMatchObject([
      '/api/service-ticket/access',
      {
        method: 'POST',
        body: JSON.stringify({ token: 'fixture-secret' }),
        headers: { 'X-ESI-CSRF': 'csrf' },
      },
    ])
    expect(
      (fetch.mock.calls as unknown as unknown[][]).every(
        (call) => !String(call[0]).includes('fixture-secret'),
      ),
    ).toBe(true)
  })
  it('uses Admin CSRF and notifies Login on a confirmed unauthorized response', async () => {
    const fetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: 'AUTH_REQUIRED' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
    )
    vi.stubGlobal('fetch', fetch)
    await expect(ticketApi.accessLink('1', 'key')).rejects.toMatchObject({
      code: 'AUTH_REQUIRED',
      status: 401,
    })
    expect(notifyAdminUnauthorized).toHaveBeenCalledOnce()
    expect(fetch.mock.calls[0]).toMatchObject([
      '/api/admin/service-tickets/1/access-link',
      { headers: { 'X-ESI-CSRF': 'admin-csrf', 'Content-Type': 'application/json' } },
    ])
  })
  it('preserves conflict/rate-limit codes and rejects HTML or network failures', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: 'VERSION_CONFLICT' }), {
            status: 409,
            headers: { 'Content-Type': 'application/json' },
          }),
      ),
    )
    await expect(ticketApi.customer('ST-2026-000001')).rejects.toMatchObject({
      code: 'VERSION_CONFLICT',
      status: 409,
    })
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response('<html>Login</html>', {
            status: 200,
            headers: { 'Content-Type': 'text/html' },
          }),
      ),
    )
    await expect(ticketApi.session()).rejects.toBeInstanceOf(TicketApiError)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline')
      }),
    )
    await expect(ticketApi.session()).rejects.toMatchObject({ code: 'BACKEND_UNAVAILABLE' })
  })
})

describe('Customer email link credential capture', () => {
  it('scrubs the fragment, preserves router state, and retains the credential only in memory', () => {
    const state = { idx: 1, key: 'router' },
      replaceState = vi.fn()
    vi.stubGlobal('window', {
      location: {
        pathname: '/service-ticket/track/ST-2026-000001',
        search: '?lang=th',
        hash: '#access=fixture-secret',
      },
      history: { state, replaceState },
    })
    captureTicketAccessToken()
    expect(pendingTicketAccessToken()).toBe('fixture-secret')
    expect(replaceState).toHaveBeenCalledWith(
      state,
      '',
      '/service-ticket/track/ST-2026-000001?lang=th',
    )
    clearTicketAccessToken()
    expect(pendingTicketAccessToken()).toBe('')
  })
  it('does not treat other-page fragments as credentials and rejects oversized secrets', () => {
    const replaceState = vi.fn()
    vi.stubGlobal('window', {
      location: { pathname: '/contact', search: '', hash: '#access=fixture-secret' },
      history: { state: null, replaceState },
    })
    captureTicketAccessToken()
    expect(pendingTicketAccessToken()).toBe('')
    expect(replaceState).not.toHaveBeenCalled()
    window.location.pathname = '/service-ticket/track'
    window.location.hash = '#access=' + 'a'.repeat(257)
    captureTicketAccessToken()
    expect(pendingTicketAccessToken()).toBe('')
    expect(replaceState).toHaveBeenCalledOnce()
  })
})
