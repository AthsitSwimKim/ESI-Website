import { useRef, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useT } from '@/i18n'
import { useCustomerTicketWorkspace } from '@/lib/customerTicketWorkspace'

export function CustomerTicketAccess() {
  const { t } = useT()
  const { ticketRef } = useParams()
  const workspace = useCustomerTicketWorkspace()
  const [reference, setReference] = useState(ticketRef || '')
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<'saved' | 'error' | null>(null)
  const busy = useRef(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!workspace.requestLink || busy.current) return
    busy.current = true
    setSending(true)
    setResult(null)
    try {
      await workspace.requestLink(reference.trim(), email.trim())
      setResult('saved')
    } catch {
      setResult('error')
    } finally {
      busy.current = false
      setSending(false)
    }
  }
  if (workspace.phase === 'confirmation_required')
    return (
      <div className="mt-6">
        <Button
          onClick={workspace.confirmAccess}
          disabled={workspace.confirming}
          className="cursor-pointer disabled:cursor-not-allowed"
        >
          {t(workspace.confirming ? 'customerTicket.opening' : 'customerTicket.confirmOpen')}
        </Button>
        {workspace.accessError && (
          <p role="alert" className="mt-3 text-sm text-esi-blue">
            {t('customerTicket.confirmError')}
          </p>
        )}
      </div>
    )
  if (
    !workspace.requestLink ||
    !['access_required', 'expired', 'not_found'].includes(workspace.phase)
  )
    return null
  return (
    <form
      onSubmit={submit}
      className="mx-auto mt-8 max-w-md border-t border-esi-border pt-6 text-left"
    >
      <h3 className="font-semibold text-esi-navy">{t('customerTicket.requestLink')}</h3>
      <fieldset disabled={sending} className="mt-4 space-y-4">
        <legend className="sr-only">{t('customerTicket.requestLink')}</legend>
        <label className="block text-sm font-medium text-esi-navy">
          {t('adminTickets.ticketNumber')}
          <input
            required
            maxLength={64}
            autoComplete="off"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            className="mt-2 block min-h-11 w-full rounded-sm border border-esi-border px-3 py-2 text-base"
          />
        </label>
        <label className="block text-sm font-medium text-esi-navy">
          {t('serviceTicket.email')}
          <input
            required
            type="email"
            maxLength={254}
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 block min-h-11 w-full rounded-sm border border-esi-border px-3 py-2 text-base"
          />
        </label>
        <Button type="submit" className="w-full cursor-pointer">
          {t(sending ? 'customerTicket.requestingLink' : 'customerTicket.requestLink')}
        </Button>
      </fieldset>
      {result && (
        <p role={result === 'error' ? 'alert' : 'status'} className="mt-4 text-sm text-esi-muted">
          {t(result === 'saved' ? 'customerTicket.linkRequested' : 'customerTicket.confirmError')}
        </p>
      )}
    </form>
  )
}
