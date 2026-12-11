import { useEffect, useRef, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/Button'
import { SectionTitle } from '@/components/ui/SectionTitle'
import {
  adminTicketStatuses,
  type AdminTicket,
  type AdminTicketStatus,
  type AdminTicketUpdate,
} from '@/data/adminServiceTickets'
import { useT } from '@/i18n'
import { useAdminTicketWorkspace } from '@/lib/adminTicketWorkspace'
import { useAdminTicketDraft } from '@/lib/adminTicketDraft'
import { TicketApiError, ticketCommandKeys } from '@/lib/ticketApi'
import { ticketImpactOptions } from '@/data/serviceTicket'
import { AdminTicketAccessLink } from '@/components/admin/AdminTicketAccessLink'
import { AdminTicketTeamMail } from '@/components/admin/AdminTicketTeamMail'
import { useAdminAuth } from '@/lib/useAdminAuth'
import { readAdminTicketDraft, writeAdminTicketDraft } from '@/lib/adminTicketDraftMemory'

/** Edit controls exist only when an authorized writer is supplied by the data provider. */
export function AdminTicketManagement({ ticket }: { ticket: AdminTicket }) {
  const { t } = useT()
  const { assignees, updateTicket, canAssign } = useAdminTicketWorkspace()
  const { user } = useAdminAuth()
  const [initial] = useState(() =>
    user ? readAdminTicketDraft(user.id, ticket.id)?.management : undefined,
  )
  const [baseline, setBaseline] = useState(
    initial?.baseline || {
      status: ticket.status,
      assignee: ticket.assignee?.id || '',
      impact: ticket.impact,
      lockVersion: ticket.lockVersion,
    },
  )
  const [status, setStatus] = useState(initial?.status || ticket.status)
  const [assignee, setAssignee] = useState(initial?.assignee ?? ticket.assignee?.id ?? '')
  const [note, setNote] = useState(initial?.note || '')
  const [impact, setImpact] = useState(initial?.impact || ticket.impact)
  const [reason, setReason] = useState(initial?.reason || '')
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<'saved' | 'error' | 'conflict' | null>(null)
  const busy = useRef(false)
  const command = useRef<AdminTicketUpdate | undefined>(initial?.pending)
  const dirty =
    status !== baseline.status ||
    assignee !== baseline.assignee ||
    impact !== baseline.impact ||
    !!note.trim() ||
    !!reason.trim()
  useAdminTicketDraft('management', dirty, saving)
  useEffect(() => {
    if (user)
      writeAdminTicketDraft(user.id, ticket.id, {
        management: dirty
          ? { baseline, status, assignee, impact, note, reason, pending: command.current }
          : null,
      })
  }, [user, ticket.id, baseline, status, assignee, impact, note, reason, dirty])
  if (
    !dirty &&
    !saving &&
    (baseline.status !== ticket.status ||
      baseline.assignee !== (ticket.assignee?.id || '') ||
      baseline.impact !== ticket.impact ||
      baseline.lockVersion !== ticket.lockVersion)
  ) {
    setBaseline({
      status: ticket.status,
      assignee: ticket.assignee?.id || '',
      impact: ticket.impact,
      lockVersion: ticket.lockVersion,
    })
    setStatus(ticket.status)
    setAssignee(ticket.assignee?.id || '')
    setImpact(ticket.impact)
  }
  const needsPublicSummary =
    status !== baseline.status && (status === 'closed' || status === 'waiting_customer')
  const reopening = baseline.status === 'closed' && status !== 'closed'
  const actionable =
    status !== baseline.status ||
    assignee !== baseline.assignee ||
    impact !== baseline.impact ||
    !!note.trim()
  const fieldClass =
    'mt-2 block min-h-11 w-full rounded-sm border border-esi-border bg-white px-3 py-2 text-sm text-esi-text disabled:opacity-60'

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!updateTicket || busy.current || !actionable) return
    busy.current = true
    setSaving(true)
    setResult(null)
    try {
      const changes = {
        status,
        impact,
        assigneeId: assignee || null,
        note: note.trim(),
        publicReply: needsPublicSummary ? reason.trim() : '',
        reason: reopening ? reason.trim() : '',
        lockVersion: baseline.lockVersion,
      }
      const { requestKey: previousKey, ...previousChanges } = command.current || {}
      if (!previousKey || JSON.stringify(previousChanges) !== JSON.stringify(changes))
        command.current = { ...changes, requestKey: ticketCommandKeys()(changes) }
      if (user)
        writeAdminTicketDraft(user.id, ticket.id, {
          management: {
            baseline,
            status,
            assignee,
            impact,
            note,
            reason,
            pending: command.current,
          },
        })
      await updateTicket(ticket.id, command.current!)
      command.current = undefined
      setNote('')
      if (needsPublicSummary || reopening) setReason('')
      setBaseline({ status, assignee, impact, lockVersion: baseline.lockVersion })
      setResult('saved')
    } catch (error) {
      if (error instanceof TicketApiError && error.status === 409) command.current = undefined
      setResult(error instanceof TicketApiError && error.status === 409 ? 'conflict' : 'error')
    } finally {
      setSaving(false)
      busy.current = false
    }
  }

  return (
    <section
      className="rounded-sm border border-esi-border bg-white p-5 sm:p-6"
      aria-labelledby="ticket-admin-manage"
    >
      <SectionTitle id="ticket-admin-manage" title={t('adminTickets.manage')} spacing="compact" />
      {updateTicket || dirty ? (
        <form onSubmit={save}>
          <fieldset disabled={saving} className="min-w-0 space-y-5">
            <legend className="sr-only">{t('adminTickets.manage')}</legend>
            <div>
              <label htmlFor="ticket-detail-status" className="text-sm font-semibold text-esi-navy">
                {t('adminTickets.status')}
              </label>
              <select
                id="ticket-detail-status"
                disabled={!updateTicket}
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as AdminTicketStatus)
                  setResult(null)
                }}
                className={fieldClass}
              >
                {adminTicketStatuses.map((item) => (
                  <option
                    key={item.value}
                    value={item.value}
                    disabled={
                      baseline.status === 'closed' &&
                      item.value !== 'closed' &&
                      item.value !== 'in_progress'
                    }
                  >
                    {t(item.label)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ticket-detail-impact" className="text-sm font-semibold text-esi-navy">
                {t('serviceTicket.impact')}
              </label>
              <select
                id="ticket-detail-impact"
                disabled={!updateTicket}
                value={impact}
                onChange={(event) => {
                  setImpact(event.target.value)
                  setResult(null)
                }}
                className={fieldClass}
              >
                {ticketImpactOptions.map((item) => (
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
                disabled={!updateTicket || canAssign === false}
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
            {(needsPublicSummary || reopening || !!reason) && (
              <div>
                <label
                  htmlFor="ticket-detail-reason"
                  className="text-sm font-semibold text-esi-navy"
                >
                  {t(
                    reopening
                      ? 'adminTickets.reopenReason'
                      : !needsPublicSummary
                        ? 'adminTickets.retainedSummary'
                        : status === 'closed'
                          ? 'adminTickets.closeSummary'
                          : 'adminTickets.customerQuestion',
                  )}
                </label>
                <textarea
                  id="ticket-detail-reason"
                  readOnly={!updateTicket}
                  required
                  maxLength={reopening ? 1000 : 5000}
                  rows={4}
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value)
                    setResult(null)
                  }}
                  className={fieldClass}
                />
                <p className="mt-2 text-xs text-esi-muted">
                  {t(
                    !needsPublicSummary && !reopening
                      ? 'adminTickets.retainedSummaryHelp'
                      : reopening
                        ? 'adminTickets.reasonInternal'
                        : 'adminTickets.summaryPublic',
                  )}
                </p>
              </div>
            )}
            <div>
              <label htmlFor="ticket-detail-note" className="text-sm font-semibold text-esi-navy">
                {t('adminTickets.internalNote')}
              </label>
              <textarea
                readOnly={!updateTicket}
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
              disabled={!updateTicket || !actionable || saving || result === 'conflict'}
              className="w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t(saving ? 'adminTickets.saving' : 'adminTickets.save')}
            </Button>
          </fieldset>
          {result && (
            <p
              role={result === 'error' || result === 'conflict' ? 'alert' : 'status'}
              className="mt-4 text-sm text-esi-blue"
            >
              {t(
                result === 'saved'
                  ? 'adminTickets.saved'
                  : result === 'conflict'
                    ? 'adminTickets.conflict'
                    : 'adminTickets.saveError',
              )}
            </p>
          )}
          {result === 'conflict' && updateTicket && (
            <Button
              type="button"
              variant="outline"
              className="mt-3 cursor-pointer"
              onClick={() => {
                command.current = undefined
                setStatus(ticket.status)
                setAssignee(ticket.assignee?.id || '')
                setImpact(ticket.impact)
                setBaseline({
                  status: ticket.status,
                  assignee: ticket.assignee?.id || '',
                  impact: ticket.impact,
                  lockVersion: ticket.lockVersion,
                })
                setResult(null)
              }}
            >
              {t('adminTickets.useLatest')}
            </Button>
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
      <AdminTicketAccessLink ticketId={ticket.id} />
      <AdminTicketTeamMail ticket={ticket} />
    </section>
  )
}
