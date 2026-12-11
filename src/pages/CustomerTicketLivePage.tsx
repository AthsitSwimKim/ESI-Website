import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import type { CustomerTicket, CustomerTicketReplyDraft } from '@/data/customerTicket'
import {
  CustomerTicketWorkspaceContext,
  type CustomerTicketWorkspace,
} from '@/lib/customerTicketWorkspace'
import {
  captureTicketAccessToken,
  clearTicketAccessToken,
  pendingTicketAccessToken,
} from '@/lib/ticketAccess'
import { TicketApiError, ticketApi, ticketCommandKeys } from '@/lib/ticketApi'
import { CustomerTicketPage } from '@/pages/CustomerTicketPage'

export function CustomerTicketLivePage() {
  const { ticketRef } = useParams()
  return <CustomerTicketLiveWorkspace key={ticketRef || 'access'} ticketRef={ticketRef} />
}
function CustomerTicketLiveWorkspace({ ticketRef }: { ticketRef?: string }) {
  const navigate = useNavigate()
  const [phase, setPhase] = useState<CustomerTicketWorkspace['phase']>('loading')
  const [ticket, setTicket] = useState<CustomerTicket>()
  const [confirming, setConfirming] = useState(false)
  const [accessError, setAccessError] = useState(false)
  const [accessExpired, setAccessExpired] = useState(false)
  const [stale, setStale] = useState(false)
  const cached = useRef<CustomerTicket | undefined>(undefined)
  const expired = useRef(false)
  const control = useRef({ alive: true, sequence: 0, loading: false, writing: false })
  const csrf = useRef('')
  const keys = useRef(ticketCommandKeys())
  const confirmBusy = useRef(false)

  const load = useCallback(
    async (background = false) => {
      const state = control.current
      if (state.loading || state.writing || expired.current) return
      state.loading = true
      const sequence = ++state.sequence
      try {
        captureTicketAccessToken()
        const validReference =
          ticketRef && /^ST-20\d{2}-\d{6,20}$/.test(ticketRef) ? ticketRef : undefined
        const session = await ticketApi.session(
          pendingTicketAccessToken() ? undefined : validReference,
        )
        if (!state.alive || sequence !== state.sequence) return
        csrf.current = session.csrfToken
        if (pendingTicketAccessToken()) {
          setPhase('confirmation_required')
          return
        }
        if (!session.authenticated || !validReference) {
          if (cached.current) {
            expired.current = true
            setAccessExpired(true)
            setPhase('ready')
            return
          }
          setTicket(undefined)
          setPhase('access_required')
          return
        }
        const result = await ticketApi.customer(validReference)
        if (!state.alive || sequence !== state.sequence) return
        if (result.ticket.reference !== validReference) throw new TicketApiError('NOT_FOUND', 404)
        cached.current = result.ticket
        setTicket(result.ticket)
        setStale(false)
        setPhase('ready')
      } catch (error) {
        if (!state.alive || sequence !== state.sequence) return
        if (error instanceof TicketApiError && [401, 403, 404, 410].includes(error.status)) {
          if (cached.current) {
            expired.current = true
            setAccessExpired(true)
            setPhase('ready')
          } else {
            setTicket(undefined)
            setPhase(error.status === 404 ? 'not_found' : 'expired')
          }
        } else if (cached.current) setStale(true)
        else if (!background) setPhase('error')
      } finally {
        state.loading = false
      }
    },
    [ticketRef],
  )

  useEffect(() => {
    const state = control.current
    state.alive = true
    state.loading = false
    state.writing = false
    ++state.sequence
    const initial = window.setTimeout(() => void load(), 0)
    const refresh = () => {
      if (document.visibilityState === 'visible' && !pendingTicketAccessToken()) void load(true)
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

  const confirmAccess = async () => {
    if (confirmBusy.current) return
    const token = pendingTicketAccessToken()
    if (!token) {
      setPhase('expired')
      return
    }
    confirmBusy.current = true
    setConfirming(true)
    setAccessError(false)
    try {
      const anonymous = await ticketApi.session()
      const result = await ticketApi.access(token, anonymous.csrfToken)
      if (!result.reference) throw new TicketApiError('BACKEND_UNAVAILABLE')
      clearTicketAccessToken()
      csrf.current = result.csrfToken
      if (ticketRef === result.reference) await load()
      else
        navigate(`/service-ticket/track/${encodeURIComponent(result.reference)}`, { replace: true })
    } catch (error) {
      if (error instanceof TicketApiError && [400, 401, 403, 404, 410].includes(error.status)) {
        clearTicketAccessToken()
        setPhase('expired')
      } else {
        setAccessError(true)
        setPhase('confirmation_required')
      }
    } finally {
      confirmBusy.current = false
      setConfirming(false)
    }
  }

  const reply = async (draft: CustomerTicketReplyDraft) => {
    if (!ticketRef || control.current.writing) throw new TicketApiError('CONFLICT', 409)
    const state = control.current
    state.writing = true
    ++state.sequence
    try {
      const requestKey = keys.current(
        { body: draft.body },
        draft.images.map((image) => image.file),
      )
      const result = await ticketApi.reply(ticketRef, draft, requestKey, csrf.current)
      keys.current = ticketCommandKeys()
      if (state.alive) {
        cached.current = result.ticket
        setTicket(result.ticket)
        setStale(false)
      }
      return { messageId: result.messageId }
    } catch (error) {
      if (error instanceof TicketApiError && [401, 403, 404, 410].includes(error.status)) {
        expired.current = true
        setAccessExpired(true)
      } else if (error instanceof TicketApiError && error.status === 409) {
        try {
          const latest = await ticketApi.customer(ticketRef)
          if (state.alive) {
            cached.current = latest.ticket
            setTicket(latest.ticket)
          }
        } catch {
          /* The original reply error preserves the local draft. */
        }
      }
      throw error
    } finally {
      state.writing = false
    }
  }

  return (
    <CustomerTicketWorkspaceContext
      value={{
        phase,
        ticket,
        retry: () => {
          if (!cached.current) setPhase('loading')
          void load(!!cached.current)
        },
        reply: phase === 'ready' && !accessExpired ? reply : undefined,
        confirmAccess,
        confirming,
        accessError,
        accessExpired,
        stale,
        requestLink: async (reference, email) => {
          const session = await ticketApi.session()
          await ticketApi.requestLink(reference, email, session.csrfToken)
        },
      }}
    >
      <CustomerTicketPage />
    </CustomerTicketWorkspaceContext>
  )
}
