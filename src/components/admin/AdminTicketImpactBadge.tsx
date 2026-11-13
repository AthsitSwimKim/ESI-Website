import { ticketImpactOptions } from '@/data/serviceTicket'
import { useT } from '@/i18n'

const toneClasses = {
  low: 'bg-esi-impact-low text-white',
  medium: 'bg-esi-impact-medium text-esi-navy',
  high: 'bg-esi-impact-high text-white',
}

export function AdminTicketImpactBadge({ impact }: { impact: string }) {
  const { t } = useT()
  const option = ticketImpactOptions.find((item) => item.value === impact)
  return (
    <span
      className={`inline-flex rounded-sm px-2.5 py-1 text-xs font-semibold ${option ? toneClasses[option.tone] : 'bg-esi-light text-esi-muted'}`}
    >
      {option ? t(option.label) : t('serviceTicket.notProvided')}
    </span>
  )
}
