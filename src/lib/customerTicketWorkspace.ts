import { createContext, useContext } from 'react'
import type { CustomerTicket, CustomerTicketReplyDraft } from '@/data/customerTicket'

export interface CustomerTicketWorkspace {
  phase:
    | 'access_required'
    | 'confirmation_required'
    | 'expired'
    | 'loading'
    | 'error'
    | 'not_found'
    | 'ready'
  ticket?: CustomerTicket
  example?: boolean
  retry?: () => void
  reply?: (draft: CustomerTicketReplyDraft) => Promise<{ messageId: string }>
  confirmAccess?: () => void
  confirming?: boolean
  accessError?: boolean
  accessExpired?: boolean
  stale?: boolean
  requestLink?: (reference: string, email: string) => Promise<void>
}

/** Safe default: a reference is not proof of access. Backend authorization is future work. */
export const CustomerTicketWorkspaceContext = createContext<CustomerTicketWorkspace>({
  phase: 'access_required',
})
export function useCustomerTicketWorkspace() {
  return useContext(CustomerTicketWorkspaceContext)
}
