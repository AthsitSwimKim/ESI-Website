import { useCallback, useContext, useRef, useState } from 'react'
import { CustomerTicketReply } from '@/components/customer/CustomerTicketReply'
import type { AdminTicket, AdminTicketUpdate } from '@/data/adminServiceTickets'
import type { CustomerTicketReplyDraft } from '@/data/customerTicket'
import { AdminTicketDraftContext } from '@/lib/adminTicketDraft'
import { useAdminTicketWorkspace } from '@/lib/adminTicketWorkspace'
import { CustomerTicketWorkspaceContext } from '@/lib/customerTicketWorkspace'
import { TicketApiError, ticketCommandKeys } from '@/lib/ticketApi'
import { useAdminAuth } from '@/lib/useAdminAuth'
import { readAdminTicketDraft, writeAdminTicketDraft } from '@/lib/adminTicketDraftMemory'

export function AdminTicketReply({ ticket }: { ticket: AdminTicket }) {
  const { updateTicket } = useAdminTicketWorkspace()
  const { user } = useAdminAuth()
  const register = useContext(AdminTicketDraftContext)
  const [initial] = useState(() =>
    user ? readAdminTicketDraft(user.id, ticket.id)?.reply : undefined,
  )
  const command = useRef<AdminTicketUpdate | undefined>(initial?.pending)
  const snapshot = useRef<CustomerTicketReplyDraft>(initial || { body: '', images: [] })
  const persist = useCallback(
    (draft: CustomerTicketReplyDraft) => {
      snapshot.current = draft
      if (user)
        writeAdminTicketDraft(user.id, ticket.id, {
          reply:
            draft.body.trim() || draft.images.length
              ? { ...draft, pending: command.current }
              : null,
        })
    },
    [user, ticket.id],
  )
  const onDraftChange = useCallback(
    (dirty: boolean, busy: boolean) => register('public-reply', { dirty, busy }),
    [register],
  )
  const publicTicket = {
    reference: ticket.number,
    subject: ticket.subject,
    description: ticket.details,
    status: ticket.status,
    system: ticket.system,
    impact: ticket.impact,
    createdAt: ticket.createdAt,
    lastPublicActivityAt: ticket.messages?.at(-1)?.createdAt || ticket.createdAt,
    contact: ticket.contact,
    images: ticket.images,
    messages: ticket.messages || [],
  }
  return (
    <CustomerTicketWorkspaceContext
      value={{
        phase: 'ready',
        ticket: publicTicket,
        reply: updateTicket
          ? async (draft) => {
              const sameDraft =
                command.current?.publicReply === draft.body &&
                (command.current.images?.length || 0) === draft.images.length &&
                draft.images.every(
                  (image, index) => image.file === command.current?.images?.[index]?.file,
                )
              if (!sameDraft)
                command.current = {
                  status: ticket.status,
                  impact: ticket.impact,
                  assigneeId: ticket.assignee?.id || null,
                  note: '',
                  publicReply: draft.body,
                  images: draft.images,
                  lockVersion: ticket.lockVersion,
                  requestKey: ticketCommandKeys()(
                    { publicReply: draft.body },
                    draft.images.map((image) => image.file),
                  ),
                }
              persist(draft)
              let result
              try {
                result = await updateTicket(ticket.id, command.current!)
              } catch (error) {
                if (
                  error instanceof TicketApiError &&
                  ['VERSION_CONFLICT', 'TICKET_CLOSED'].includes(error.code)
                )
                  command.current = undefined
                persist(snapshot.current)
                throw error
              }
              if (!result) throw new TicketApiError('REQUEST_FAILED')
              command.current = undefined
              persist({ body: '', images: [] })
              return { messageId: result.messages?.at(-1)?.id || '' }
            }
          : undefined,
      }}
    >
      <CustomerTicketReply
        staff
        onDraftChange={onDraftChange}
        initialDraft={initial}
        onDraftSnapshot={persist}
      />
    </CustomerTicketWorkspaceContext>
  )
}
