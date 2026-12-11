import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useBlocker, useParams } from 'react-router-dom'
import { useT } from '@/i18n'
import { AdminTicketDraftContext, type AdminTicketDraftState } from '@/lib/adminTicketDraft'
import { useAdminAuth } from '@/lib/useAdminAuth'
import { clearAdminTicketDraft } from '@/lib/adminTicketDraftMemory'
export function AdminTicketDraftProvider({ children }: { children: ReactNode }) {
  const { t } = useT()
  const { user } = useAdminAuth()
  const { ticketId } = useParams()
  const [drafts, setDrafts] = useState<Record<string, AdminTicketDraftState>>({})
  const register = useCallback(
    (key: string, state: AdminTicketDraftState | null) =>
      setDrafts((old) => {
        const next = { ...old }
        if (state) next[key] = state
        else delete next[key]
        return next
      }),
    [],
  )
  const dirty = Object.values(drafts).some((state) => state.dirty)
  const busy = Object.values(drafts).some((state) => state.busy)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      (dirty || busy) && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (!busy && window.confirm(t('admin.discard'))) {
      if (user && ticketId) clearAdminTicketDraft(user.id, ticketId)
      blocker.proceed()
    } else blocker.reset()
  }, [blocker, busy, t, user, ticketId])
  useEffect(() => {
    if (!dirty && !busy) return
    const prevent = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', prevent)
    return () => window.removeEventListener('beforeunload', prevent)
  }, [dirty, busy])
  return <AdminTicketDraftContext value={register}>{children}</AdminTicketDraftContext>
}
