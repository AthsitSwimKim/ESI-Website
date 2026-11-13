import { Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'

import { AdminTicketShell } from '@/components/admin/AdminTicketShell'
import { AdminTicketList } from '@/components/admin/AdminTicketList'
import { Button } from '@/components/ui/Button'
import { Reveal } from '@/components/ui/Reveal'
import { adminTicketStatuses, type AdminTicketFilters } from '@/data/adminServiceTickets'
import { services } from '@/data/services'
import { ticketImpactOptions } from '@/data/serviceTicket'
import { useT } from '@/i18n'

function TicketFilters({
  initial,
  apply,
  clear,
}: {
  initial: AdminTicketFilters
  apply: (filters: AdminTicketFilters) => void
  clear: () => void
}) {
  const { t, l } = useT()
  const [draft, setDraft] = useState(initial)
  const fieldClass =
    'mt-2 block min-h-11 w-full min-w-0 rounded-sm border border-esi-border bg-white px-3 py-2 text-sm text-esi-text'
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    apply(draft)
  }
  return (
    <form
      onSubmit={submit}
      className="rounded-sm border border-esi-border bg-white p-5 sm:p-6"
      aria-label={t('adminTickets.filters')}
    >
      <div className="grid min-w-0 items-end gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <label htmlFor="ticket-search" className="text-[13px] font-semibold text-esi-navy">
            {t('adminTickets.search')}
          </label>
          <input
            id="ticket-search"
            type="search"
            maxLength={180}
            value={draft.search}
            onChange={(event) => setDraft({ ...draft, search: event.target.value })}
            placeholder={t('adminTickets.searchPlaceholder')}
            className={fieldClass}
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="ticket-status" className="text-[13px] font-semibold text-esi-navy">
            {t('adminTickets.status')}
          </label>
          <select
            id="ticket-status"
            value={draft.status}
            onChange={(event) => setDraft({ ...draft, status: event.target.value })}
            className={fieldClass}
          >
            <option value="">{t('adminTickets.all')}</option>
            {adminTicketStatuses.map((status) => (
              <option key={status.value} value={status.value}>
                {t(status.label)}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="ticket-system-filter" className="text-[13px] font-semibold text-esi-navy">
            {t('serviceTicket.system')}
          </label>
          <select
            id="ticket-system-filter"
            value={draft.system}
            onChange={(event) => setDraft({ ...draft, system: event.target.value })}
            className={fieldClass}
          >
            <option value="">{t('adminTickets.all')}</option>
            {services.map((service) => (
              <option key={service.slug} value={service.slug}>
                {l(service.name)}
              </option>
            ))}
            <option value="other">{t('serviceTicket.otherSystem')}</option>
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="ticket-impact-filter" className="text-[13px] font-semibold text-esi-navy">
            {t('serviceTicket.impact')}
          </label>
          <select
            id="ticket-impact-filter"
            value={draft.impact}
            onChange={(event) => setDraft({ ...draft, impact: event.target.value })}
            className={fieldClass}
          >
            <option value="">{t('adminTickets.all')}</option>
            {ticketImpactOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            size="sm"
            icon={null}
            leadingIcon={<Search size={16} />}
            className="min-h-11 cursor-pointer"
          >
            {t('adminTickets.apply')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            icon={null}
            onClick={() => {
              setDraft({ search: '', status: '', system: '', impact: '' })
              clear()
            }}
            className="min-h-11 cursor-pointer"
          >
            {t('adminTickets.clear')}
          </Button>
        </div>
      </div>
    </form>
  )
}

/** Product list UI: records and permissions come from the workspace provider. */
export function AdminServiceTicketsPage() {
  const { t } = useT()
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || ''
  const system = params.get('system') || ''
  const impact = params.get('impact') || ''
  const filters: AdminTicketFilters = {
    search: (params.get('q') || '').slice(0, 180),
    status: adminTicketStatuses.some((item) => item.value === status) ? status : '',
    system: services.some((item) => item.slug === system) || system === 'other' ? system : '',
    impact: ticketImpactOptions.some((item) => item.value === impact) ? impact : '',
  }
  const clear = () => setParams(new URLSearchParams())
  return (
    <AdminTicketShell
      title={t('adminTickets.title')}
      path="/admin-portal-update/service-tickets"
      action={
        <>
          {import.meta.env.DEV && (
            <Button
              to="/admin-portal-update/service-tickets/example"
              state={{ ticketListSearch: params.toString() }}
            >
              {t('adminTickets.openExample')}
            </Button>
          )}
          <Button to="/service-ticket" variant="outline">
            {t('adminTickets.publicForm')}
          </Button>
        </>
      }
    >
      <Reveal immediate delay={0.1}>
        <AdminTicketList
          filters={filters}
          onClear={clear}
          onStatus={(nextStatus) => {
            const result = new URLSearchParams(params)
            if (nextStatus) result.set('status', nextStatus)
            else result.delete('status')
            result.delete('page')
            setParams(result)
          }}
        >
          <TicketFilters
            key={params.toString()}
            initial={filters}
            apply={(next) => {
              const result = new URLSearchParams()
              if (next.search.trim()) result.set('q', next.search.trim())
              if (next.status) result.set('status', next.status)
              if (next.system) result.set('system', next.system)
              if (next.impact) result.set('impact', next.impact)
              setParams(result)
            }}
            clear={clear}
          />
        </AdminTicketList>
      </Reveal>
    </AdminTicketShell>
  )
}
