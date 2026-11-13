import { useCallback, useMemo, useRef, useState } from 'react'

import { Button } from '@/components/ui/Button'
import {
  adminTicketStatuses,
  type AdminTicketEntry,
  type AdminTicketStatus,
  type AdminTicketUpdate,
} from '@/data/adminServiceTickets'
import { createAdminTicketExample } from '@/data/adminTicketExample'
import { useT } from '@/i18n'
import { AdminTicketWorkspaceContext } from '@/lib/adminTicketWorkspace'
import { AdminServiceTicketDetailPage } from '@/pages/AdminServiceTicketDetailPage'

/** Dev-only, labelled example. Its edits exist only in this mounted page. */
export function AdminServiceTicketExamplePage() {
  const { t, lang } = useT()
  const example = useMemo(() => createAdminTicketExample(lang), [lang])
  const sequence = useRef(0)
  const [edits, setEdits] = useState<{
    status: AdminTicketStatus
    assigneeId: string | null
    notes: AdminTicketEntry[]
    activity: AdminTicketEntry[]
  }>({ status: 'in_progress', assigneeId: 'example-engineer', notes: [], activity: [] })
  const updateTicket = useCallback(
    async (_id: string, changes: AdminTicketUpdate) => {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const createdAt = new Date().toISOString()
      const batch = ++sequence.current
      const author = example.assignees[0]!.name
      setEdits((previous) => {
        const activity: AdminTicketEntry[] = []
        if (changes.status !== previous.status)
          activity.push({
            id: `example-status-${batch}`,
            author,
            createdAt,
            body: t('adminTickets.exampleStatusChange').replace(
              '{status}',
              t(adminTicketStatuses.find((item) => item.value === changes.status)!.label),
            ),
          })
        if (changes.assigneeId !== previous.assigneeId)
          activity.push({
            id: `example-assignee-${batch}`,
            author,
            createdAt,
            body: t('adminTickets.exampleAssigneeChange').replace(
              '{name}',
              example.assignees.find((item) => item.id === changes.assigneeId)?.name ||
                t('adminTickets.unassigned'),
            ),
          })
        if (changes.note)
          activity.push({
            id: `example-note-event-${batch}`,
            author,
            createdAt,
            body: t('adminTickets.exampleNoteAdded'),
          })
        return {
          status: changes.status,
          assigneeId: changes.assigneeId,
          notes: changes.note
            ? [
                ...previous.notes,
                { id: `example-note-${batch}`, author, body: changes.note, createdAt },
              ]
            : previous.notes,
          activity: [...previous.activity, ...activity],
        }
      })
    },
    [example, t],
  )
  const ticket = {
    ...example.ticket,
    status: edits.status,
    assignee: example.assignees.find((person) => person.id === edits.assigneeId) || null,
    notes: [...example.ticket.notes, ...edits.notes],
    activity: [...example.ticket.activity, ...edits.activity],
  }

  return (
    <AdminTicketWorkspaceContext
      value={{ phase: 'ready', tickets: [ticket], assignees: example.assignees, updateTicket }}
    >
      <AdminServiceTicketDetailPage
        recordId={ticket.id}
        notice={
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-sm border border-esi-border bg-white px-5 py-4">
            <div>
              <p className="text-sm font-semibold text-esi-blue">
                {t('adminTickets.exampleLabel')}
              </p>
              <p className="mt-1 max-w-[75ch] text-sm text-esi-muted">
                {t('adminTickets.exampleNotice')}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              icon={null}
              onClick={() => window.location.reload()}
              className="cursor-pointer"
            >
              {t('adminTickets.resetExample')}
            </Button>
          </div>
        }
      />
    </AdminTicketWorkspaceContext>
  )
}
