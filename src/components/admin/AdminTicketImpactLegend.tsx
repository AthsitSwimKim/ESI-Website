import { ticketImpactOptions } from '@/data/serviceTicket'
import { useT } from '@/i18n'
import { countAdminTicketImpacts } from '@/lib/adminServiceTickets'
import { useAdminTicketWorkspace } from '@/lib/adminTicketWorkspace'

const toneClasses = {
  low: 'bg-esi-impact-low text-white',
  medium: 'bg-esi-impact-medium text-esi-navy',
  high: 'bg-esi-impact-high text-white',
}

/** Impact totals use the full workspace collection, like the status summaries. */
export function AdminTicketImpactLegend() {
  const { t, lang } = useT()
  const workspace = useAdminTicketWorkspace()
  const ready = workspace.phase === 'ready'
  const counts = countAdminTicketImpacts(ready ? workspace.tickets : [])

  return (
    <div
      role="group"
      aria-labelledby="admin-ticket-impact-legend"
      className="mb-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:gap-5"
    >
      <p id="admin-ticket-impact-legend" className="text-sm font-semibold text-esi-navy">
        {t('adminTickets.impactLevels')}
      </p>
      <ul className="grid min-w-0 flex-1 gap-2 sm:grid-cols-3">
        {ticketImpactOptions.toReversed().map((impact) => (
          <li
            key={impact.value}
            className={`flex min-h-14 min-w-0 items-center justify-between gap-4 rounded-sm px-4 py-3 text-sm font-medium ${toneClasses[impact.tone]}`}
          >
            <span className="min-w-0">{t(impact.label)}</span>
            <span className="inline-flex shrink-0 items-baseline gap-1.5">
              <span className="text-2xl font-semibold tabular-nums">
                {ready ? counts[impact.value].toLocaleString(lang) : '—'}
              </span>{' '}
              <span className="text-xs">{t('adminTickets.records')}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
