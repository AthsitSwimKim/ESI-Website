import { adminTicketStatuses, type AdminTicketStatus } from '@/data/adminServiceTickets'
import { useT } from '@/i18n'
import { cn } from '@/lib/utils'

export function AdminTicketStatusBadge({ status }: { status: AdminTicketStatus }) {
  const { t } = useT()
  const item = adminTicketStatuses.find((value) => value.value === status)!
  return (
    <span
      className={cn(
        'inline-flex rounded-sm px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
        status === 'waiting_customer'
          ? 'bg-esi-light text-esi-muted'
          : status === 'in_progress'
            ? 'bg-esi-secondary/10 text-esi-blue'
            : 'bg-esi-blue/10 text-esi-blue',
      )}
    >
      {t(item.label)}
    </span>
  )
}
