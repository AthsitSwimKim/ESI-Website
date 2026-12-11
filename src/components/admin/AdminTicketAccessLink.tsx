import { useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useT } from '@/i18n'
import { useAdminTicketWorkspace } from '@/lib/adminTicketWorkspace'
import { formatTicketTime } from '@/lib/adminServiceTickets'
import { useAdminTicketDraft } from '@/lib/adminTicketDraft'

export function AdminTicketAccessLink({ ticketId }: { ticketId: string }) {
  const { t, lang } = useT()
  const { issueAccessLink, revokeAccess } = useAdminTicketWorkspace()
  const [link, setLink] = useState<{ url: string; expiresAt: string }>()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<'error' | 'copied' | 'revoked' | null>(null)
  const active = useRef(false)
  const input = useRef<HTMLInputElement>(null)
  useAdminTicketDraft('access', false, busy)
  if (!issueAccessLink) return null
  async function generate() {
    if (active.current || !issueAccessLink) return
    active.current = true
    setBusy(true)
    setResult(null)
    try {
      setLink(await issueAccessLink(ticketId))
    } catch {
      setResult('error')
    } finally {
      active.current = false
      setBusy(false)
    }
  }
  async function copy() {
    if (!link) return
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(link.url)
      else {
        input.current?.select()
        if (!document.execCommand('copy')) throw new Error('Clipboard unavailable')
      }
      setResult('copied')
    } catch {
      input.current?.select()
      setResult('error')
    }
  }
  async function revoke() {
    if (active.current || !revokeAccess || !window.confirm(t('adminTickets.revokeConfirm'))) return
    active.current = true
    setBusy(true)
    setResult(null)
    try {
      await revokeAccess(ticketId)
      setLink(undefined)
      setResult('revoked')
    } catch {
      setResult('error')
    } finally {
      active.current = false
      setBusy(false)
    }
  }
  return (
    <div className="mt-6 border-t border-esi-border pt-5">
      <h3 className="text-sm font-semibold text-esi-navy">{t('adminTickets.customerLink')}</h3>
      <p className="mt-2 text-xs text-esi-muted">{t('adminTickets.customerLinkHelp')}</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => void generate()}
        disabled={busy}
        className="mt-4 min-h-11 cursor-pointer"
      >
        {t(busy ? 'adminTickets.saving' : 'adminTickets.generateLink')}
      </Button>
      {revokeAccess && (
        <Button
          type="button"
          variant="link"
          icon={null}
          size="sm"
          onClick={() => void revoke()}
          disabled={busy}
          className="mt-3 min-h-11 cursor-pointer"
        >
          {t('adminTickets.revokeAccess')}
        </Button>
      )}
      {link && (
        <div className="mt-4 space-y-3">
          <label className="block text-xs text-esi-muted">
            {t('adminTickets.privateLink')}
            <input
              ref={input}
              readOnly
              value={link.url}
              autoComplete="off"
              onFocus={(event) => event.target.select()}
              className="mt-2 block min-h-11 w-full rounded-sm border border-esi-border bg-esi-light px-3 text-sm text-esi-navy"
            />
          </label>
          <p className="text-xs text-esi-muted">
            {t('adminTickets.linkExpires').replace(
              '{time}',
              formatTicketTime(link.expiresAt, lang) || link.expiresAt,
            )}
          </p>
          <Button
            type="button"
            size="sm"
            onClick={() => void copy()}
            className="min-h-11 cursor-pointer"
          >
            {t('adminTickets.copyLink')}
          </Button>
        </div>
      )}
      {result && (
        <p role={result === 'error' ? 'alert' : 'status'} className="mt-3 text-xs text-esi-blue">
          {t(
            result === 'copied'
              ? 'adminTickets.linkCopied'
              : result === 'revoked'
                ? 'adminTickets.accessRevoked'
                : 'adminTickets.linkError',
          )}
        </p>
      )}
    </div>
  )
}
