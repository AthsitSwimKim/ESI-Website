import { useEffect, useState, type FormEvent } from 'react'
import { useBlocker } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { SectionTitle } from '@/components/ui/SectionTitle'
import {
  adminTicketStatuses,
  type AdminTicket,
  type AdminTicketStatus,
} from '@/data/adminServiceTickets'
import { useT } from '@/i18n'
import { useAdminTicketWorkspace } from '@/lib/adminTicketWorkspace'

/** Edit controls exist only when an authorized writer is supplied by the data provider. */
export function AdminTicketManagement({ ticket }: { ticket: AdminTicket }) {
  const { t } = useT()
  const { assignees, updateTicket } = useAdminTicketWorkspace()
  const [status, setStatus] = useState(ticket.status)
  const [assignee, setAssignee] = useState(ticket.assignee?.id || '')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<'saved' | 'error' | null>(null)
  const dirty =
    status !== ticket.status || assignee !== (ticket.assignee?.id || '') || !!note.trim()
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !!updateTicket && (dirty || saving) && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (!saving && window.confirm(t('admin.discard'))) blocker.proceed()
    else blocker.reset()
  }, [blocker, saving, t])
  useEffect(() => {
    if (!updateTicket || (!dirty && !saving)) return
    const preventUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', preventUnload)
    return () => window.removeEventListener('beforeunload', preventUnload)
  }, [updateTicket, dirty, saving])
  const fieldClass =
    'mt-2 block min-h-11 w-full rounded-sm border border-esi-border bg-white px-3 py-2 text-sm text-esi-text disabled:opacity-60'

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!updateTicket || saving || !dirty) return
    setSaving(true)
    setResult(null)
    try {
      await updateTicket(ticket.id, { status, assigneeId: assignee || null, note: note.trim() })
      setNote('')
      setResult('saved')
    } catch {
      setResult('error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section
      className="rounded-sm border border-esi-border bg-white p-5 sm:p-6"
      aria-labelledby="ticket-admin-manage"
    >
      <SectionTitle id="ticket-admin-manage" title={t('adminTickets.manage')} spacing="compact" />
      {updateTicket ? (
        <form onSubmit={save}>
          <fieldset disabled={saving} className="min-w-0 space-y-5">
            <legend className="sr-only">{t('adminTickets.manage')}</legend>
            <div>
              <label htmlFor="ticket-detail-status" className="text-sm font-semibold text-esi-navy">
                {t('adminTickets.status')}
              </label>
              <select
                id="ticket-detail-status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as AdminTicketStatus)
                  setResult(null)
                }}
                className={fieldClass}
              >
                {adminTicketStatuses.map((item) => (
                  <option key={item.value} value={item.value}>
                    {t(item.label)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="ticket-detail-assignee"
                className="text-sm font-semibold text-esi-navy"
              >
                {t('adminTickets.assignee')}
              </label>
              <select
                id="ticket-detail-assignee"
                value={assignee}
                onChange={(event) => {
                  setAssignee(event.target.value)
                  setResult(null)
                }}
                className={fieldClass}
              >
                <option value="">{t('adminTickets.unassigned')}</option>
                {ticket.assignee &&
                  !assignees.some((person) => person.id === ticket.assignee!.id) && (
                    <option value={ticket.assignee.id}>{ticket.assignee.name}</option>
                  )}
                {assignees.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ticket-detail-note" className="text-sm font-semibold text-esi-navy">
                {t('adminTickets.internalNote')}
              </label>
              <textarea
                id="ticket-detail-note"
                rows={5}
                maxLength={5000}
                value={note}
                onChange={(event) => {
                  setNote(event.target.value)
                  setResult(null)
                }}
                className={fieldClass}
              />
            </div>
            <Button
              type="submit"
              disabled={!dirty || saving}
              className="w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t(saving ? 'adminTickets.saving' : 'adminTickets.save')}
            </Button>
          </fieldset>
          {result && (
            <p
              role={result === 'error' ? 'alert' : 'status'}
              className="mt-4 text-sm text-esi-blue"
            >
              {t(result === 'saved' ? 'adminTickets.saved' : 'adminTickets.saveError')}
            </p>
          )}
        </form>
      ) : (
        <dl className="space-y-5">
          <div>
            <dt className="text-sm text-esi-muted">{t('adminTickets.status')}</dt>
            <dd className="mt-2 font-semibold text-esi-navy">
              {t(adminTicketStatuses.find((item) => item.value === ticket.status)!.label)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-esi-muted">{t('adminTickets.assignee')}</dt>
            <dd className="mt-2 font-semibold text-esi-navy">
              {ticket.assignee?.name || t('adminTickets.unassigned')}
            </dd>
          </div>
        </dl>
      )}
    </section>
  )
}
