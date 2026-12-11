import { createContext, useContext } from 'react'

import type { AdminTicket, AdminTicketPerson, AdminTicketUpdate } from '@/data/adminServiceTickets'

/** Authorized live provider and isolated Dev examples supply the same product UI boundary. */
export type AdminTicketWorkspace = {
  phase: 'loading' | 'error' | 'ready'
  tickets: readonly AdminTicket[]
  assignees: readonly AdminTicketPerson[]
  retry?: () => void
  updateTicket?: (id: string, changes: AdminTicketUpdate) => Promise<AdminTicket | void>
  canAssign?: boolean
  accessLost?: boolean
  stale?: boolean
  issueAccessLink?: (id: string) => Promise<{ url: string; expiresAt: string }>
  revokeAccess?: (id: string) => Promise<void>
}

// The current frontend collection is empty and read-only. No fixture is shipped to users.
export const AdminTicketWorkspaceContext = createContext<AdminTicketWorkspace>({
  phase: 'ready',
  tickets: [],
  assignees: [],
})

export function useAdminTicketWorkspace() {
  return useContext(AdminTicketWorkspaceContext)
}
