import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import type { AdminTicket, AdminTicketPerson, AdminTicketUpdate } from '@/data/adminServiceTickets'
import { AdminTicketWorkspaceContext } from '@/lib/adminTicketWorkspace'
import { TicketApiError, ticketApi, ticketCommandKeys } from '@/lib/ticketApi'
import { useAdminAuth } from '@/lib/useAdminAuth'

export function AdminTicketDataProvider({ children }: { children: ReactNode }) {
  const { ticketId } = useParams()
  const { user } = useAdminAuth()
  const [phase, setPhase] = useState<'loading' | 'error' | 'ready'>('loading')
  const [tickets, setTickets] = useState<AdminTicket[]>([])
  const [assignees, setAssignees] = useState<AdminTicketPerson[]>([])
  const [accessLost, setAccessLost] = useState(false)
  const [stale, setStale] = useState(false)
  const lost = useRef(false)
  const control = useRef({ alive: true, sequence: 0, loading: false, writing: false })
  const records = useRef<AdminTicket[]>([])
  const load = useCallback(
    async (background = false) => {
      const state = control.current
      if (state.loading || state.writing || (background && lost.current)) return
      state.loading = true
      const sequence = ++state.sequence
      try {
        const list = await ticketApi.adminList()
        let next = list.tickets
        if (ticketId && /^\d+$/.test(ticketId)) {
          try {
            const { ticket } = await ticketApi.adminDetail(ticketId)
            next = [...next.filter((item) => item.id !== ticket.id), ticket]
          } catch (error) {
            if (!(error instanceof TicketApiError) || error.status !== 404) throw error
            const cached = records.current.find((item) => item.id === ticketId)
            if (cached) {
              lost.current = true
              setAccessLost(true)
              setPhase('ready')
              return
            }
            next = next.filter((item) => item.id !== ticketId)
          }
        }
        if (!state.alive || sequence !== state.sequence) return
        records.current = next
        setTickets(next)
        setAssignees(list.assignees)
        lost.current = false
        setAccessLost(false)
        setStale(false)
        setPhase('ready')
      } catch {
        if (state.alive && sequence === state.sequence) {
          if (records.current.length) setStale(true)
          else if (!background) setPhase('error')
        }
      } finally {
        state.loading = false
      }
    },
    [ticketId],
  )
  useEffect(() => {
    const state = control.current
    state.alive = true
    state.loading = false
    ++state.sequence
    const initial = window.setTimeout(() => void load(), 0)
    const refresh = () => {
      if (document.visibilityState === 'visible') void load(true)
    }
    const interval = window.setInterval(refresh, 12000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      state.alive = false
      ++state.sequence
      window.clearInterval(interval)
      window.clearTimeout(initial)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [load])
  async function updateTicket(id: string, changes: AdminTicketUpdate) {
    const state = control.current
    if (state.writing) throw new TicketApiError('CONFLICT', 409)
    const ticket = records.current.find((item) => item.id === id)
    if (ticket?.lockVersion === undefined) throw new TicketApiError('CONFLICT', 409)
    state.writing = true
    ++state.sequence
    try {
      const key = changes.requestKey
      const version = changes.lockVersion
      if (!key || version === undefined) throw new TicketApiError('INVALID_COMMAND')
      const result = await ticketApi.adminUpdate(id, changes, version, key)
      if (state.alive) {
        records.current = records.current.map((item) =>
          item.id === id ? { ...result.ticket, teamMail: item.teamMail } : item,
        )
        setTickets(records.current)
      }
      return result.ticket
    } catch (error) {
      if (error instanceof TicketApiError && error.status === 409) {
        try {
          const latest = await ticketApi.adminDetail(id)
          if (state.alive) {
            records.current = records.current.map((item) => (item.id === id ? latest.ticket : item))
            setTickets(records.current)
          }
        } catch {
          /* Preserve the original write error and all drafts. */
        }
      }
      throw error
    } finally {
      state.writing = false
    }
  }
  return (
    <AdminTicketWorkspaceContext
      value={{
        phase,
        tickets,
        assignees,
        canAssign: !accessLost && user?.role === 'admin',
        accessLost,
        stale,
        retry: () => {
          if (!records.current.length) setPhase('loading')
          lost.current = false
          void load()
        },
        updateTicket: accessLost ? undefined : updateTicket,
        issueAccessLink:
          !accessLost && user?.role === 'admin'
            ? async (id) => {
                const result = await ticketApi.accessLink(id, ticketCommandKeys()({ id }))
                const url = new URL(
                  '/service-ticket/track/' + encodeURIComponent(result.reference),
                  window.location.origin,
                )
                url.hash = new URLSearchParams({ access: result.token }).toString()
                return { url: url.href, expiresAt: result.expiresAt }
              }
            : undefined,
        revokeAccess:
          !accessLost && user?.role === 'admin'
            ? async (id) => {
                await ticketApi.revokeAccess(id, ticketCommandKeys()({ id }))
                await load(true)
              }
            : undefined,
      }}
    >
      {children}
    </AdminTicketWorkspaceContext>
  )
}
