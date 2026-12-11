import type {
  AdminTicket,
  AdminTicketPerson,
  AdminTicketTeamMail,
  AdminTicketUpdate,
} from '@/data/adminServiceTickets'
import type { CustomerTicket, CustomerTicketReplyDraft } from '@/data/customerTicket'
import type { TicketDraft } from '@/data/serviceTicket'
import { notifyAdminUnauthorized, requireAdminCsrfToken } from '@/lib/adminAuth'

export class TicketApiError extends Error {
  readonly code: string
  readonly status: number
  constructor(code: string, status = 0) {
    super(code)
    this.code = code
    this.status = status
  }
}

/** Reuse a command key only for the same draft and the same File objects on a retry. */
export function ticketCommandKeys() {
  let previous: { payload: string; files: readonly File[]; key: string } | undefined
  return (value: unknown, files: readonly File[] = []) => {
    const payload = JSON.stringify(value)
    if (
      previous?.payload === payload &&
      previous.files.length === files.length &&
      files.every((file, index) => file === previous!.files[index])
    )
      return previous.key
    const bytes = crypto.getRandomValues(new Uint8Array(24))
    const key = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
    previous = { payload, files: [...files], key }
    return key
  }
}

async function request<T>(
  path: string,
  options: { payload?: unknown; files?: readonly File[]; csrf?: string; admin?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = {}
  let body: FormData | string | undefined
  if (options.payload !== undefined) {
    headers['X-ESI-CSRF'] = options.admin ? await requireAdminCsrfToken() : options.csrf || ''
    if (options.files) {
      const form = new FormData()
      form.set('payload', JSON.stringify(options.payload))
      for (const file of options.files) form.append('images[]', file, file.name)
      body = form
    } else {
      headers['Content-Type'] = 'application/json'
      body = JSON.stringify(options.payload)
    }
  }
  let response: Response
  try {
    response = await fetch(path, {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers,
      body,
      signal: AbortSignal.timeout(45000),
      redirect: 'error',
    })
  } catch {
    throw new TicketApiError('BACKEND_UNAVAILABLE')
  }
  if (options.admin && response.status === 401) notifyAdminUnauthorized()
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw new TicketApiError('BACKEND_UNAVAILABLE', response.status)
  let value
  try {
    value = await response.json()
  } catch {
    throw new TicketApiError('BACKEND_UNAVAILABLE', response.status)
  }
  if (!response.ok)
    throw new TicketApiError(
      typeof value?.error === 'string' ? value.error : 'REQUEST_FAILED',
      response.status,
    )
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new TicketApiError('BACKEND_UNAVAILABLE', response.status)
  return value as T
}

export interface CustomerTicketSession {
  authenticated: boolean
  reference?: string
  csrfToken: string
}
export interface TicketReceipt {
  reference: string
  notification?: string
}
const publicBase = '/api/service-ticket'
const customerPath = (reference: string) =>
  `${publicBase}/customer/${encodeURIComponent(reference)}`
export const ticketApi = {
  session: (reference?: string) =>
    request<CustomerTicketSession>(
      reference ? `${customerPath(reference)}/session` : `${publicBase}/session`,
    ),
  intake: (draft: TicketDraft, files: readonly File[], requestKey: string, csrf: string) =>
    request<TicketReceipt>(`${publicBase}/intake`, {
      payload: { ...draft, requestKey },
      files,
      csrf,
    }),
  access: (token: string, csrf: string) =>
    request<CustomerTicketSession>(`${publicBase}/access`, { payload: { token }, csrf }),
  requestLink: (reference: string, email: string, csrf: string) =>
    request<{ accepted: boolean }>(`${publicBase}/request-link`, {
      payload: { reference, email },
      csrf,
    }),
  customer: (reference: string) => request<{ ticket: CustomerTicket }>(customerPath(reference)),
  reply: (reference: string, draft: CustomerTicketReplyDraft, requestKey: string, csrf: string) =>
    request<{ messageId: string; ticket: CustomerTicket }>(`${customerPath(reference)}/replies`, {
      payload: { body: draft.body, requestKey },
      files: draft.images.map((image) => image.file),
      csrf,
    }),
  adminList: () =>
    request<{ tickets: AdminTicket[]; assignees: AdminTicketPerson[]; canAssign?: boolean }>(
      '/api/admin/service-tickets',
      { admin: true },
    ),
  adminDetail: (id: string) =>
    request<{ ticket: AdminTicket }>(`/api/admin/service-tickets/${encodeURIComponent(id)}`, {
      admin: true,
    }),
  adminUpdate: (id: string, changes: AdminTicketUpdate, lockVersion: number, requestKey: string) =>
    request<{ ticket: AdminTicket }>(`/api/admin/service-tickets/${encodeURIComponent(id)}`, {
      admin: true,
      payload: {
        status: changes.status,
        impact: changes.impact,
        assigneeId: changes.assigneeId,
        publicReply: changes.publicReply,
        internalNote: changes.note,
        reason: changes.reason,
        lockVersion,
        requestKey,
      },
      files: changes.images?.map((image) => image.file) || [],
    }),
  accessLink: (id: string, requestKey: string) =>
    request<{ reference: string; token: string; expiresAt: string }>(
      `/api/admin/service-tickets/${encodeURIComponent(id)}/access-link`,
      { admin: true, payload: { requestKey } },
    ),
  revokeAccess: (id: string, requestKey: string) =>
    request<{ revoked: boolean }>(
      `/api/admin/service-tickets/${encodeURIComponent(id)}/revoke-access`,
      { admin: true, payload: { requestKey } },
    ),
  retryTeamMail: (id: string) =>
    request<{ teamMail: AdminTicketTeamMail }>(
      `/api/admin/service-tickets/${encodeURIComponent(id)}/retry-team-mail`,
      { admin: true, payload: {} },
    ),
}
