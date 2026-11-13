import {
  adminTicketStatuses,
  type AdminTicket,
  type AdminTicketFilters,
  type AdminTicketStatus,
} from '@/data/adminServiceTickets'
import { ticketImpactOptions } from '@/data/serviceTicket'
import type { Lang } from '@/types'

export function filterAdminTickets(
  tickets: readonly AdminTicket[],
  filters: AdminTicketFilters,
): AdminTicket[] {
  const search = filters.search.trim().normalize('NFKC').toLocaleLowerCase()
  return tickets
    .filter(
      (ticket) =>
        (!filters.status || ticket.status === filters.status) &&
        (!filters.system || ticket.system === filters.system) &&
        (!filters.impact || ticket.impact === filters.impact) &&
        (!search ||
          [
            ticket.number,
            ticket.subject,
            ticket.contact.name,
            ticket.contact.company,
            ticket.contact.email,
            ticket.contact.phone,
            ticket.contact.site,
          ].some((value) => value.normalize('NFKC').toLocaleLowerCase().includes(search))),
    )
    .toSorted((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0))
}

export function countAdminTickets(
  tickets: readonly AdminTicket[],
): Record<AdminTicketStatus, number> {
  const counts = Object.fromEntries(
    adminTicketStatuses.map((status) => [status.value, 0]),
  ) as Record<AdminTicketStatus, number>
  for (const ticket of tickets) counts[ticket.status]++
  return counts
}

export function ticketDetailPath(id: string) {
  return `/admin-portal-update/service-tickets/${encodeURIComponent(id)}`
}

/** Return only to this list; navigation state can never choose an external destination. */
export function ticketListReturnPath(state: unknown) {
  const base = '/admin-portal-update/service-tickets'
  if (!state || typeof state !== 'object' || !('ticketListSearch' in state)) return base
  if (typeof state.ticketListSearch !== 'string') return base
  const source = new URLSearchParams(state.ticketListSearch)
  const result = new URLSearchParams()
  for (const key of ['q', 'status', 'system', 'impact', 'page']) {
    const value = source.get(key)
    if (value) result.set(key, value.slice(0, 180))
  }
  return result.size ? `${base}?${result}` : base
}

export function countAdminTicketImpacts(tickets: readonly AdminTicket[]) {
  return Object.fromEntries(
    ticketImpactOptions.map((impact) => [
      impact.value,
      tickets.filter((ticket) => ticket.impact === impact.value).length,
    ]),
  ) as Record<(typeof ticketImpactOptions)[number]['value'], number>
}

export function formatTicketTime(value: string, lang: Lang): string | null {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat(lang === 'th' ? 'th-TH' : 'en-GB', {
    timeZone: 'Asia/Bangkok',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
}
