import { createContext, useContext, useEffect } from 'react'
export interface AdminTicketDraftState {
  dirty: boolean
  busy: boolean
}
export const AdminTicketDraftContext = createContext<
  (key: string, state: AdminTicketDraftState | null) => void
>(() => {})
export function useAdminTicketDraft(key: string, dirty: boolean, busy: boolean) {
  const register = useContext(AdminTicketDraftContext)
  useEffect(() => {
    register(key, { dirty, busy })
    return () => register(key, null)
  }, [register, key, dirty, busy])
}
