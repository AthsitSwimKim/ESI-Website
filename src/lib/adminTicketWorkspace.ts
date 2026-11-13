import { createContext, useContext } from 'react'

import type { AdminTicket, AdminTicketPerson, AdminTicketUpdate } from '@/data/adminServiceTickets'

/** UI boundary for the future authorized data provider. No database or API is added here. */
export type AdminTicketWorkspace = {
  phase: 'loading' | 'error' | 'ready'
  tickets: readonly AdminTicket[]
  assignees: readonly AdminTicketPerson[]
  retry?: () => void
  updateTicket?: (id: string, changes: AdminTicketUpdate) => Promise<void>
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
