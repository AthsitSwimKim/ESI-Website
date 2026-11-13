import { describe, expect, it } from 'vitest'
import type { AdminTicket, AdminTicketFilters } from '@/data/adminServiceTickets'
import {
  countAdminTickets,
  countAdminTicketImpacts,
  filterAdminTickets,
  formatTicketTime,
  ticketDetailPath,
  ticketListReturnPath,
} from './adminServiceTickets'

const empty: AdminTicketFilters = { search: '', status: '', system: '', impact: '' }
const fixture = (id: string, changes: Partial<AdminTicket> = {}): AdminTicket => ({
  id,
  number: `QA-${id}`,
  createdAt: '2026-11-12T00:00:00Z',
  status: 'new',
  system: 'paga',
  impact: 'partial',
  subject: 'QA network issue',
  details: 'Test fixture only',
  contact: {
    name: 'ผู้ทดสอบ',
    company: 'QA Company',
    email: 'qa@example.test',
    phone: '0001234567',
    site: 'QA Site',
  },
  assignee: null,
  images: [],
  notes: [],
  activity: [],
  ...changes,
})

describe('Admin Ticket product data views', () => {
  it('returns to list filters/page without accepting an external return destination', () => {
    expect(ticketListReturnPath({ ticketListSearch: 'q=QA&status=new&page=2' })).toBe(
      '/admin-portal-update/service-tickets?q=QA&status=new&page=2',
    )
    for (const state of [
      null,
      'https://example.test',
      { ticketListSearch: 123 },
      { ticketListSearch: 'returnTo=https://example.test' },
    ])
      expect(ticketListReturnPath(state)).toBe('/admin-portal-update/service-tickets')
  })
  it('counts each impact across statuses and ignores unrecognised impacts', () => {
    expect(countAdminTicketImpacts([])).toEqual({ unavailable: 0, partial: 0, question: 0 })
    const tickets = Object.freeze([
      fixture('1', { impact: 'question' }),
      fixture('2', { impact: 'partial' }),
      fixture('3', { impact: 'partial', status: 'closed' }),
      fixture('4', { impact: 'unavailable' }),
      fixture('5', { impact: 'unrecognised' }),
    ])
    expect(countAdminTicketImpacts(tickets)).toEqual({ unavailable: 1, partial: 2, question: 1 })
  })
  it('uses actual collection counts and includes zero statuses', () => {
    expect(countAdminTickets([])).toEqual({
      new: 0,
      in_progress: 0,
      waiting_customer: 0,
      closed: 0,
    })
    expect(
      countAdminTickets([fixture('1'), fixture('2'), fixture('3', { status: 'closed' })]),
    ).toEqual({ new: 2, in_progress: 0, waiting_customer: 0, closed: 1 })
  })
  it('combines filters with AND rather than returning unrelated requests', () => {
    const tickets = [
      fixture('1'),
      fixture('2', { status: 'closed' }),
      fixture('3', { system: 'radio' }),
      fixture('4', { impact: 'unavailable' }),
    ]
    expect(
      filterAdminTickets(tickets, {
        search: 'qa',
        status: 'new',
        system: 'paga',
        impact: 'partial',
      }).map((ticket) => ticket.id),
    ).toEqual(['1'])
  })
  it('supports Thai contacts, phone and case/width-normalized text', () => {
    for (const search of ['  ｑａ－１  ', 'ผู้ทดสอบ', 'EXAMPLE.TEST', '000123', 'qa site'])
      expect(filterAdminTickets([fixture('1')], { ...empty, search })).toHaveLength(1)
    expect(filterAdminTickets([fixture('1')], { ...empty, search: 'absent' })).toHaveLength(0)
  })
  it('sorts newest first without mutating source records or order', () => {
    const old = fixture('old', { createdAt: '2026-11-11T00:00:00Z' })
    const recent = fixture('recent')
    const tickets = Object.freeze([old, recent])
    expect(filterAdminTickets(tickets, empty)).toEqual([recent, old])
    expect(tickets).toEqual([old, recent])
  })
  it('encodes record paths and formats timestamps in Bangkok, not host time', () => {
    expect(ticketDetailPath('case/1?name=test')).toBe(
      '/admin-portal-update/service-tickets/case%2F1%3Fname%3Dtest',
    )
    expect(formatTicketTime('2026-11-12T00:00:00Z', 'en')).toContain('07:00')
    expect(formatTicketTime('invalid', 'th')).toBeNull()
  })
})
