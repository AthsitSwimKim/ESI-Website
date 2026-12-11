import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import type { AdminTicket } from '@/data/adminServiceTickets'
import { useT } from '@/i18n'
import { useAdminTicketWorkspace } from '@/lib/adminTicketWorkspace'
import { ticketApi } from '@/lib/ticketApi'

const statusLabels = {
  pending: 'adminTickets.teamMailPending',
  processing: 'adminTickets.teamMailProcessing',
  accepted: 'adminTickets.teamMailAccepted',
  failed: 'adminTickets.teamMailFailed',
} as const

export function AdminTicketTeamMail({ ticket }: { ticket: AdminTicket }) {
  const { t } = useT()
  const workspace = useAdminTicketWorkspace()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  if (!ticket.teamMail || !workspace.canAssign) return null

  async function send() {
    setBusy(true)
    setFailed(false)
    try {
      const { teamMail } = await ticketApi.retryTeamMail(ticket.id)
      setFailed(teamMail.state === 'pending' || teamMail.state === 'failed')
    } catch {
      setFailed(true)
    } finally {
      workspace.retry?.()
      setBusy(false)
    }
  }

  return (
    <div className="mt-6 border-t border-esi-border pt-5">
      <h3 className="text-sm font-semibold text-esi-navy">{t('adminTickets.teamMail')}</h3>
      <p role="status" className="mt-2 text-xs text-esi-muted">
        {t(statusLabels[ticket.teamMail.state])}
      </p>
      {ticket.teamMail.canRetry && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="mt-4 min-h-11 cursor-pointer"
          disabled={busy}
          onClick={() => void send()}
        >
          {t(busy ? 'adminTickets.teamMailProcessing' : 'adminTickets.retryTeamMail')}
        </Button>
      )}
      {failed && ticket.teamMail.state !== 'accepted' && (
        <p role="alert" className="mt-3 text-xs text-esi-blue">
          {t('adminTickets.teamMailError')}
        </p>
      )}
    </div>
  )
}
