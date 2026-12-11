import { ArrowDown, Headset } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'
import { CustomerTicketImages } from '@/components/customer/CustomerTicketImages'
import { CustomerTicketReply } from '@/components/customer/CustomerTicketReply'
import { SectionTitle } from '@/components/ui/SectionTitle'
import type { CustomerTicket } from '@/data/customerTicket'
import { formatTicketTime } from '@/lib/adminServiceTickets'
import { useT } from '@/i18n'

export function CustomerTicketConversation({
  ticket,
  viewer = 'customer',
  children,
}: {
  ticket: Pick<CustomerTicket, 'messages'>
  viewer?: 'customer' | 'team'
  children?: ReactNode
}) {
  const { t, lang } = useT()
  const viewport = useRef<HTMLDivElement>(null)
  const nearBottom = useRef(true)
  const displayed = useRef(false)
  const [atBottom, setAtBottom] = useState(true)
  const reducedMotion = useReducedMotion()
  const latest = ticket.messages.at(-1)
  useEffect(() => {
    const element = viewport.current
    if (element && (nearBottom.current || latest?.author === viewer)) {
      element.scrollTo({
        top: element.scrollHeight,
        behavior: reducedMotion || !displayed.current ? 'auto' : 'smooth',
      })
    }
    displayed.current = true
  }, [latest?.id, latest?.author, reducedMotion, viewer])
  const heading = viewer === 'team' ? 'ticket-admin-conversation' : 'customer-conversation'
  const label = t(viewer === 'team' ? 'adminTickets.conversation' : 'customerTicket.conversation')
  return (
    <section
      className="min-w-0 overflow-hidden rounded-sm border border-esi-border bg-white"
      aria-labelledby={heading}
    >
      <div className="flex items-center gap-3 border-b border-esi-border px-4 py-4 sm:px-5">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-esi-blue text-white"
        >
          <Headset size={21} />
        </span>
        <SectionTitle id={heading} title={label} spacing="none" />
      </div>
      <div className="relative">
        <div
          ref={viewport}
          role="log"
          aria-label={label}
          aria-live="polite"
          aria-relevant="additions text"
          tabIndex={0}
          onScroll={() => {
            const element = viewport.current
            if (!element) return
            const close = element.scrollHeight - element.scrollTop - element.clientHeight < 64
            nearBottom.current = close
            setAtBottom(close)
          }}
          onLoadCapture={() => {
            const element = viewport.current
            if (element && nearBottom.current) element.scrollTo({ top: element.scrollHeight })
          }}
          className="h-[360px] overflow-y-auto overscroll-contain bg-esi-light/60 px-3 py-5 outline-offset-[-3px] sm:h-[420px] sm:px-5"
        >
          {ticket.messages.length ? (
            <ol className="space-y-4">
              {ticket.messages.map((message) => (
                <li
                  key={message.id}
                  className={`flex ${message.author === viewer ? 'justify-end' : 'justify-start'}`}
                >
                  <article
                    id={`customer-message-${encodeURIComponent(message.id)}`}
                    tabIndex={-1}
                    className="max-w-[88%] min-w-0 outline-offset-4 sm:max-w-[78%]"
                  >
                    <p
                      className={`mb-1 px-2 text-xs font-medium [overflow-wrap:anywhere] text-esi-muted ${message.author === viewer ? 'text-right' : ''}`}
                    >
                      {t(
                        message.author === 'team'
                          ? 'customerTicket.team'
                          : viewer === 'customer'
                            ? 'customerTicket.you'
                            : 'serviceTicket.contactName',
                      )}
                      <span className="ml-2 font-normal">{message.authorName}</span>
                    </p>
                    <div
                      className={`min-w-0 rounded-2xl px-4 py-3 ${message.author !== viewer ? 'rounded-bl-sm border border-esi-border bg-white text-esi-text' : 'rounded-br-sm bg-esi-blue text-white'}`}
                    >
                      {message.body && (
                        <p className="text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap sm:text-base">
                          {message.body}
                        </p>
                      )}
                      <CustomerTicketImages images={message.images} chat />
                    </div>
                    <time
                      dateTime={message.createdAt}
                      className={`mt-1 block px-2 text-[11px] text-esi-muted ${message.author === viewer ? 'text-right' : ''}`}
                    >
                      {formatTicketTime(message.createdAt, lang)}
                    </time>
                  </article>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-esi-muted">{t('customerTicket.noMessages')}</p>
          )}
        </div>
        {!atBottom && (
          <button
            type="button"
            onClick={() =>
              viewport.current?.scrollTo({
                top: viewport.current.scrollHeight,
                behavior: reducedMotion ? 'auto' : 'smooth',
              })
            }
            className="absolute bottom-3 left-1/2 inline-flex min-h-11 -translate-x-1/2 cursor-pointer items-center gap-2 rounded-full border border-esi-border bg-white px-4 text-xs font-semibold whitespace-nowrap text-esi-blue shadow-card"
          >
            <ArrowDown aria-hidden size={15} />
            {t('customerTicket.latestMessages')}
          </button>
        )}
      </div>
      {children ?? <CustomerTicketReply />}
    </section>
  )
}
