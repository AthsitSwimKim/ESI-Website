import { ChevronLeft, ChevronRight, CircleAlert, Inbox, SearchX, Ticket } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import type { ReactNode } from 'react'

import { AdminTicketStatusBadge } from '@/components/admin/AdminTicketStatusBadge'
import { AdminTicketImpactLegend } from '@/components/admin/AdminTicketImpactLegend'
import { Button } from '@/components/ui/Button'
import {
  adminTicketColumns,
  adminTicketStatuses,
  type AdminTicketFilters,
} from '@/data/adminServiceTickets'
import { services } from '@/data/services'
import { ticketImpactOptions } from '@/data/serviceTicket'
import { useT } from '@/i18n'
import {
  countAdminTickets,
  filterAdminTickets,
  formatTicketTime,
  ticketDetailPath,
} from '@/lib/adminServiceTickets'
import { useAdminTicketWorkspace } from '@/lib/adminTicketWorkspace'
import { clampPage } from '@/lib/pagination'
import { cn } from '@/lib/utils'

export function AdminTicketList({
  filters,
  onStatus,
  onClear,
  children,
}: {
  filters: AdminTicketFilters
  onStatus: (status: string) => void
  onClear: () => void
  children: ReactNode
}) {
  const { t, l, lang } = useT()
  const workspace = useAdminTicketWorkspace()
  const [params, setParams] = useSearchParams()
  const detailState = { ticketListSearch: params.toString() }
  const ready = workspace.phase === 'ready'
  const tickets = ready ? workspace.tickets : []
  const counts = countAdminTickets(tickets)
  const results = filterAdminTickets(tickets, filters)
  const hasFilters = Object.values(filters).some(Boolean)
  const totalPages = Math.ceil(results.length / 25)
  const page = Math.min(clampPage(params.get('page'), totalPages), Math.max(1, totalPages))
  const rows = results.slice((page - 1) * 25, page * 25)
  const systemName = (id: string) => {
    const service = services.find((item) => item.slug === id)
    return service ? l(service.name) : t('serviceTicket.otherSystem')
  }
  const impactName = (id: string) => {
    const item = ticketImpactOptions.find((value) => value.value === id)
    return item ? t(item.label) : t('serviceTicket.notProvided')
  }
  function changePage(next: number) {
    const result = new URLSearchParams(params)
    if (next <= 1) result.delete('page')
    else result.set('page', String(next))
    setParams(result)
    document.getElementById('admin-ticket-list-title')?.focus()
  }
  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {adminTicketStatuses.map((status) => (
          <button
            key={status.value}
            type="button"
            disabled={!ready}
            aria-pressed={filters.status === status.value}
            onClick={() => onStatus(filters.status === status.value ? '' : status.value)}
            className={cn(
              'flex min-w-0 cursor-pointer items-start gap-3 rounded-sm border bg-white px-4 py-5 text-left transition-colors hover:border-esi-blue disabled:cursor-default sm:gap-4 sm:px-5',
              filters.status === status.value
                ? 'border-esi-blue ring-1 ring-esi-blue'
                : 'border-esi-border',
            )}
          >
            <Ticket aria-hidden size={23} className="mt-1 hidden shrink-0 text-esi-blue sm:block" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-esi-navy">{t(status.label)}</span>
              <span className="mt-2 block text-3xl font-semibold text-esi-navy tabular-nums">
                {ready ? counts[status.value].toLocaleString(lang) : '—'}
              </span>
            </span>
          </button>
        ))}
      </div>
      <AdminTicketImpactLegend />
      {children}
      <section
        className="mt-6 overflow-hidden rounded-sm border border-esi-border bg-white"
        aria-labelledby="admin-ticket-list-title"
        aria-busy={workspace.phase === 'loading'}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-esi-border px-5 py-5 sm:px-6">
          <h2
            id="admin-ticket-list-title"
            tabIndex={-1}
            className="display-title text-lg text-esi-blue outline-offset-4"
          >
            {t('adminTickets.listTitle')}
          </h2>
          {ready && (
            <p role="status" className="text-sm text-esi-muted">
              {results.length.toLocaleString(lang)} {t('adminTickets.records')}
            </p>
          )}
        </div>
        {workspace.phase === 'loading' ? (
          <p role="status" className="px-6 py-16 text-center text-sm text-esi-muted">
            {t('adminTickets.loading')}
          </p>
        ) : workspace.phase === 'error' ? (
          <div className="px-6 py-12 text-center">
            <CircleAlert aria-hidden size={36} className="mx-auto text-esi-blue" />
            <p role="alert" className="mt-4 text-sm text-esi-muted">
              {t('adminTickets.loadError')}
            </p>
            {workspace.retry && (
              <Button onClick={workspace.retry} className="mt-5 cursor-pointer">
                {t('admin.retry')}
              </Button>
            )}
          </div>
        ) : (
          <>
            <div
              role="region"
              aria-label={t('adminTickets.tableLabel')}
              tabIndex={0}
              className="hidden overflow-x-auto md:block"
            >
              <table className="w-full min-w-[1050px] border-collapse text-left text-sm">
                <caption className="sr-only">{t('adminTickets.listTitle')}</caption>
                <thead className="bg-esi-light text-esi-navy">
                  <tr>
                    {adminTicketColumns.map((column) => (
                      <th key={column} scope="col" className="px-5 py-4 font-semibold">
                        {t(column)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((ticket) => (
                    <tr
                      key={ticket.id}
                      className="border-t border-esi-border hover:bg-esi-light/60"
                    >
                      <td className="px-5 py-5">
                        <Link
                          to={ticketDetailPath(ticket.id)}
                          state={detailState}
                          className="font-semibold whitespace-nowrap text-esi-blue hover:underline"
                        >
                          {ticket.number}
                        </Link>
                      </td>
                      <td className="px-5 py-5 text-esi-muted">
                        {formatTicketTime(ticket.createdAt, lang) || t('serviceTicket.notProvided')}
                      </td>
                      <td className="px-5 py-5">
                        <p className="font-medium text-esi-navy">{ticket.contact.name}</p>
                        <p className="mt-1 text-xs text-esi-muted">{ticket.contact.company}</p>
                      </td>
                      <td className="max-w-64 px-5 py-5 [overflow-wrap:anywhere] text-esi-navy">
                        {ticket.subject}
                      </td>
                      <td className="px-5 py-5 text-esi-muted">{systemName(ticket.system)}</td>
                      <td className="px-5 py-5">
                        <AdminTicketStatusBadge status={ticket.status} />
                      </td>
                      <td className="px-5 py-5 text-esi-muted">{impactName(ticket.impact)}</td>
                      <td className="px-5 py-5">
                        <Link
                          to={ticketDetailPath(ticket.id)}
                          state={detailState}
                          aria-label={t('adminTickets.openTicket').replace(
                            '{number}',
                            ticket.number,
                          )}
                          className="inline-flex min-h-11 items-center gap-1 font-semibold whitespace-nowrap text-esi-blue hover:underline"
                        >
                          {t('adminTickets.viewDetails')}
                          <ChevronRight aria-hidden size={16} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > 0 ? (
              <div className="divide-y divide-esi-border md:hidden">
                {rows.map((ticket) => (
                  <article key={ticket.id} className="space-y-4 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Link
                        to={ticketDetailPath(ticket.id)}
                        state={detailState}
                        className="font-semibold text-esi-blue hover:underline"
                      >
                        {ticket.number}
                      </Link>
                      <AdminTicketStatusBadge status={ticket.status} />
                    </div>
                    <h3 className="font-semibold [overflow-wrap:anywhere] text-esi-navy">
                      {ticket.subject}
                    </h3>
                    <p className="text-sm [overflow-wrap:anywhere] text-esi-muted">
                      {ticket.contact.name} · {ticket.contact.company}
                    </p>
                    <p className="text-sm text-esi-muted">{systemName(ticket.system)}</p>
                    <p className="text-xs text-esi-muted">
                      {formatTicketTime(ticket.createdAt, lang)}
                    </p>
                    <Link
                      to={ticketDetailPath(ticket.id)}
                      state={detailState}
                      aria-label={t('adminTickets.openTicket').replace('{number}', ticket.number)}
                      className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-esi-blue"
                    >
                      {t('adminTickets.viewDetails')}
                      <ChevronRight aria-hidden size={16} />
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <div className="px-6 py-14 text-center sm:py-16">
                {hasFilters ? (
                  <SearchX
                    aria-hidden
                    size={40}
                    strokeWidth={1.25}
                    className="mx-auto text-esi-muted"
                  />
                ) : (
                  <Inbox
                    aria-hidden
                    size={40}
                    strokeWidth={1.25}
                    className="mx-auto text-esi-muted"
                  />
                )}
                <h3 className="mt-4 text-base font-semibold text-esi-navy">
                  {t(hasFilters ? 'adminTickets.noResultsTitle' : 'adminTickets.emptyTitle')}
                </h3>
                <p className="mx-auto mt-2 max-w-[60ch] text-sm leading-relaxed text-esi-muted">
                  {t(hasFilters ? 'adminTickets.noResultsNote' : 'adminTickets.emptyNote')}
                </p>
                {hasFilters && (
                  <Button
                    onClick={onClear}
                    variant="outline"
                    className="mt-5 cursor-pointer"
                    icon={null}
                  >
                    {t('adminTickets.clear')}
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </section>
      {ready && results.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-sm text-esi-muted">
          <p>
            {t('adminTickets.resultsRange')
              .replace('{from}', String((page - 1) * 25 + 1))
              .replace('{to}', String(Math.min(page * 25, results.length)))
              .replace('{total}', String(results.length))}
          </p>
          {totalPages > 1 && (
            <nav aria-label={t('adminTickets.pagination')} className="flex items-center gap-3">
              <Button
                variant="outline"
                icon={null}
                leadingIcon={<ChevronLeft size={16} />}
                disabled={page <= 1}
                onClick={() => changePage(page - 1)}
                className="cursor-pointer disabled:opacity-50"
              >
                {t('pagination.previous')}
              </Button>
              <span>
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                icon={<ChevronRight size={16} />}
                disabled={page >= totalPages}
                onClick={() => changePage(page + 1)}
                className="cursor-pointer disabled:opacity-50"
              >
                {t('pagination.next')}
              </Button>
            </nav>
          )}
        </div>
      )}
    </>
  )
}
