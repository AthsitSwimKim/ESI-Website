import { ImagePlus, LoaderCircle, Send, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useBlocker } from 'react-router-dom'
import { customerReplyLimit } from '@/data/customerTicket'
import { ticketImageLimits } from '@/data/serviceTicket'
import { useCustomerTicketWorkspace } from '@/lib/customerTicketWorkspace'
import { useTicketImages } from '@/lib/useTicketImages'
import { useT } from '@/i18n'
import type { CustomerTicketReplyDraft } from '@/data/customerTicket'

function ReplyDraftGuard({ dirty, sending }: { dirty: boolean; sending: boolean }) {
  const { t } = useT()
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      (dirty || sending) && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (!sending && window.confirm(t('customerTicket.discard'))) blocker.proceed()
    else blocker.reset()
  }, [blocker, sending, t])
  useEffect(() => {
    if (!dirty && !sending) return
    const preventUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', preventUnload)
    return () => window.removeEventListener('beforeunload', preventUnload)
  }, [dirty, sending])
  return null
}

export function CustomerTicketReply({
  staff = false,
  onDraftChange,
  initialDraft,
  onDraftSnapshot,
}: {
  staff?: boolean
  onDraftChange?: (dirty: boolean, sending: boolean) => void
  initialDraft?: CustomerTicketReplyDraft
  onDraftSnapshot?: (draft: CustomerTicketReplyDraft) => void
} = {}) {
  const { t } = useT()
  const workspace = useCustomerTicketWorkspace()
  const attachments = useTicketImages()
  const [body, setBody] = useState(initialDraft?.body || '')
  const seed = useRef(initialDraft)
  const [restoring, setRestoring] = useState(!!initialDraft?.images.length)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<'saved' | 'error' | null>(null)
  const mounted = useRef(true)
  const inFlight = useRef(false)
  const textarea = useRef<HTMLTextAreaElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const dirty = !!body.trim() || !!attachments.images.length || attachments.reading || restoring
  const closed = workspace.ticket?.status === 'closed'
  const allowed = !!workspace.reply && !closed && workspace.phase === 'ready'
  useEffect(() => {
    if (!seed.current?.images.length) return
    const timer = window.setTimeout(() => {
      void attachments
        .add(seed.current!.images.map((image) => image.file))
        .finally(() => setRestoring(false))
    }, 0)
    return () => window.clearTimeout(timer)
    // A seed is restored once; later edits belong to this mounted composer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (!restoring)
      onDraftSnapshot?.({
        body,
        images: attachments.images.map(({ file, width, height }) => ({ file, width, height })),
      })
  }, [body, attachments.images, restoring, onDraftSnapshot])
  const imageHelp = t('customerTicket.imageHelp')
    .replace('{count}', String(ticketImageLimits.count))
    .replace('{size}', String(ticketImageLimits.bytes / 1024 / 1024))
  useEffect(() => {
    const element = textarea.current
    if (!element) return
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, 144)}px`
  }, [body, allowed])
  useEffect(() => {
    onDraftChange?.(dirty, sending || restoring)
    return () => onDraftChange?.(false, false)
  }, [onDraftChange, dirty, sending, restoring])
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !allowed ||
      !workspace.reply ||
      !dirty ||
      restoring ||
      attachments.reading ||
      inFlight.current
    )
      return
    inFlight.current = true
    setSending(true)
    setResult(null)
    try {
      await workspace.reply({
        body: body.trim(),
        images: attachments.images.map(({ file, width, height }) => ({ file, width, height })),
      })
      if (!mounted.current) return
      setBody('')
      attachments.clear()
      setResult('saved')
      requestAnimationFrame(() => textarea.current?.focus({ preventScroll: true }))
    } catch {
      if (mounted.current) setResult('error')
    } finally {
      inFlight.current = false
      if (mounted.current) setSending(false)
    }
  }
  return (
    <section
      className="scroll-mt-6 border-t border-esi-border bg-white p-3 sm:p-4"
      aria-labelledby="customer-ticket-reply"
    >
      {!staff && <ReplyDraftGuard dirty={dirty} sending={sending || restoring} />}
      <h3 id="customer-ticket-reply" className="sr-only">
        {t(staff ? 'adminTickets.publicReply' : 'customerTicket.replyHeading')}
      </h3>
      {!allowed && (
        <p role="status" className="px-1 text-sm text-esi-muted">
          {t(
            closed
              ? staff
                ? 'adminTickets.closedReply'
                : 'customerTicket.closedReply'
              : 'customerTicket.readOnly',
          )}
        </p>
      )}
      {(allowed || dirty) && (
        <form onSubmit={submit} className={!allowed ? 'mt-3' : undefined}>
          <fieldset disabled={sending || restoring} className="min-w-0">
            <legend className="sr-only">
              {t(staff ? 'adminTickets.publicReply' : 'customerTicket.replyHeading')}
            </legend>
            {!allowed && dirty && (
              <p className="mb-3 text-sm text-esi-muted">{t('customerTicket.draftRetained')}</p>
            )}
            {!!attachments.images.length && (
              <ul
                aria-label={t('serviceTicket.attachments')}
                className="mb-3 flex flex-wrap gap-2 px-1"
              >
                {attachments.images.map((image) => (
                  <li
                    key={image.id}
                    className="relative w-24 min-w-0 overflow-hidden rounded-xl border border-esi-border bg-esi-light"
                  >
                    <img
                      src={image.url}
                      alt={image.file.name}
                      width={image.width}
                      height={image.height}
                      className="h-20 w-full object-contain"
                    />
                    <p
                      className="truncate px-2 py-1 text-[11px] text-esi-muted"
                      title={image.file.name}
                    >
                      {image.file.name}
                    </p>
                    {allowed && (
                      <button
                        type="button"
                        onClick={() => attachments.remove(image.id)}
                        disabled={attachments.reading}
                        aria-label={t('serviceTicket.removeImageNamed').replace(
                          '{name}',
                          image.file.name,
                        )}
                        className="absolute top-0 right-0 flex size-11 cursor-pointer items-center justify-center rounded-bl-xl bg-white/95 text-esi-blue hover:bg-esi-light disabled:cursor-not-allowed"
                      >
                        <X aria-hidden size={18} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <input
              ref={input}
              type="file"
              accept={ticketImageLimits.accept}
              multiple
              hidden
              disabled={!allowed}
              aria-label={t('serviceTicket.chooseImages')}
              onChange={(event) => {
                const files = Array.from(event.target.files ?? [])
                event.target.value = ''
                void attachments.add(files)
              }}
            />
            <div className="flex items-end gap-2">
              {allowed && (
                <button
                  type="button"
                  onClick={() => input.current?.click()}
                  disabled={
                    attachments.reading || attachments.images.length >= ticketImageLimits.count
                  }
                  aria-label={t('serviceTicket.chooseImages')}
                  title={t('serviceTicket.chooseImages')}
                  aria-describedby="customer-reply-image-help"
                  className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-esi-blue transition-colors hover:bg-esi-light active:bg-esi-border disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ImagePlus aria-hidden size={23} />
                </button>
              )}
              <label htmlFor="customer-reply-body" className="sr-only">
                {t('customerTicket.message')}
              </label>
              <textarea
                ref={textarea}
                id="customer-reply-body"
                rows={1}
                maxLength={customerReplyLimit}
                readOnly={!allowed}
                value={body}
                onChange={(event) => {
                  setBody(event.target.value)
                  setResult(null)
                }}
                onKeyDown={(event) => {
                  if (
                    event.key !== 'Enter' ||
                    event.shiftKey ||
                    event.ctrlKey ||
                    event.altKey ||
                    event.metaKey ||
                    event.nativeEvent.isComposing ||
                    event.keyCode === 229 ||
                    !window.matchMedia('(hover: hover) and (pointer: fine)').matches
                  )
                    return
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }}
                placeholder={t('customerTicket.replyPlaceholder')}
                aria-describedby="customer-reply-help"
                className="block max-h-36 min-h-11 min-w-0 flex-1 resize-none rounded-3xl border border-esi-border bg-esi-light px-4 py-2.5 text-base leading-6 text-esi-text"
              />
              {allowed && (
                <button
                  type="submit"
                  disabled={!dirty || attachments.reading || sending}
                  aria-label={t(
                    sending
                      ? 'customerTicket.sending'
                      : workspace.example
                        ? 'customerTicket.tryReply'
                        : staff
                          ? 'adminTickets.sendReply'
                          : 'customerTicket.sendReply',
                  )}
                  title={t(
                    workspace.example
                      ? 'customerTicket.tryReply'
                      : staff
                        ? 'adminTickets.sendReply'
                        : 'customerTicket.sendReply',
                  )}
                  className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-esi-blue text-white transition-colors hover:bg-esi-secondary active:bg-esi-navy disabled:cursor-not-allowed disabled:bg-esi-light disabled:text-esi-muted"
                >
                  {sending ? (
                    <LoaderCircle
                      aria-hidden
                      size={20}
                      className="animate-spin motion-reduce:animate-none"
                    />
                  ) : (
                    <Send aria-hidden size={20} />
                  )}
                </button>
              )}
            </div>
            <p id="customer-reply-help" className="sr-only">
              {t('customerTicket.replyHelp').replace('{max}', String(customerReplyLimit))}
            </p>
            <p className="mt-2 px-1 text-xs text-esi-muted">
              <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">
                {t('customerTicket.chatKeyboardHelp')} ·{' '}
              </span>
              <span id="customer-reply-image-help">{imageHelp}</span>
            </p>
            {(attachments.reading || !!attachments.images.length) && (
              <p role="status" className="mt-2 px-1 text-xs text-esi-muted">
                {attachments.reading
                  ? t('serviceTicket.readingImages')
                  : t('serviceTicket.imageCount')
                      .replace('{count}', String(attachments.images.length))
                      .replace('{max}', String(ticketImageLimits.count))}
              </p>
            )}
            {attachments.error && (
              <p role="alert" className="mt-2 px-1 text-sm font-medium text-esi-blue">
                {t(attachments.error)
                  .replace('{count}', String(ticketImageLimits.count))
                  .replace('{size}', String(ticketImageLimits.bytes / 1024 / 1024))}
              </p>
            )}
          </fieldset>
          {result && (
            <p
              role={result === 'error' ? 'alert' : 'status'}
              className="mt-2 px-1 text-xs font-medium text-esi-blue"
            >
              {t(
                result === 'error'
                  ? 'customerTicket.replyError'
                  : workspace.example
                    ? 'customerTicket.exampleReplied'
                    : 'customerTicket.replySaved',
              )}
            </p>
          )}
        </form>
      )}
    </section>
  )
}
