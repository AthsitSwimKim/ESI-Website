import { CircleAlert, Clock3, LockKeyhole } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { CustomerTicketShell } from '@/components/customer/CustomerTicketShell'
import { CustomerTicketConversation } from '@/components/customer/CustomerTicketConversation'
import { CustomerTicketImages } from '@/components/customer/CustomerTicketImages'
import { CustomerTicketAccess } from '@/components/customer/CustomerTicketAccess'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Button } from '@/components/ui/Button'
import { Reveal } from '@/components/ui/Reveal'
import { customerTicketStatuses, type CustomerTicketStatus } from '@/data/customerTicket'
import { ticketImpactOptions } from '@/data/serviceTicket'
import { services } from '@/data/services'
import { useT } from '@/i18n'
import { useCustomerTicketWorkspace } from '@/lib/customerTicketWorkspace'
import { formatTicketTime } from '@/lib/adminServiceTickets'

export function CustomerTicketPage({
  exampleControls,
}: {
  exampleControls?: {
    status: CustomerTicketStatus
    pending: boolean
    setStatus: (status: CustomerTicketStatus) => void
  }
} = {}) {
  const { t, l, lang } = useT()
  const { ticketRef } = useParams()
  const workspace = useCustomerTicketWorkspace()
  const candidate = workspace.phase === 'ready' ? workspace.ticket : undefined
  const ticket =
    candidate && (!ticketRef || ticketRef === candidate.reference) ? candidate : undefined
  const state = workspace.phase === 'ready' && !ticket ? 'not_found' : workspace.phase
  const status = customerTicketStatuses.find((item) => item.value === ticket?.status)
  const impact = ticketImpactOptions.find((item) => item.value === ticket?.impact)
  const service = services.find((item) => item.slug === ticket?.system)
  const panel = 'min-w-0 rounded-sm border border-esi-border bg-white p-5 sm:p-6'
  const impactClasses = {
    low: 'bg-esi-impact-low text-white',
    medium: 'bg-esi-impact-medium text-esi-navy',
    high: 'bg-esi-impact-high text-white',
  }
  return (
    <CustomerTicketShell>
      <Reveal immediate>
        <SectionTitle
          as="h1"
          title={t('customerTicket.title')}
          subtitle={t('customerTicket.lead')}
        />
        {workspace.example && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-sm border border-esi-border bg-white p-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-esi-blue">
                {t('customerTicket.exampleLabel')}
              </p>
              <p className="mt-1 max-w-[72ch] text-sm text-esi-muted">
                {t('customerTicket.exampleNotice')}
              </p>
            </div>
            {exampleControls && (
              <div className="flex max-w-full flex-wrap items-end gap-3">
                <label className="min-w-0 text-sm text-esi-navy">
                  {t('customerTicket.exampleStatus')}
                  <select
                    aria-label={t('customerTicket.exampleStatus')}
                    disabled={exampleControls.pending}
                    value={exampleControls.status}
                    onChange={(event) =>
                      exampleControls.setStatus(event.target.value as CustomerTicketStatus)
                    }
                    className="mt-1 block min-h-11 max-w-full rounded-sm border border-esi-border bg-white px-2 text-sm"
                  >
                    {customerTicketStatuses.map((item) => (
                      <option key={item.value} value={item.value}>
                        {t(item.label)}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  variant="outline"
                  size="sm"
                  icon={null}
                  disabled={exampleControls.pending}
                  onClick={() => window.location.reload()}
                  className="min-h-11 cursor-pointer"
                >
                  {t('customerTicket.resetExample')}
                </Button>
              </div>
            )}
          </div>
        )}
        {!ticket || !status ? (
          <section
            className={`${panel} py-12 text-center`}
            aria-labelledby="customer-access-title"
            aria-busy={state === 'loading'}
          >
            {state === 'loading' ? (
              <Clock3 aria-hidden size={36} className="mx-auto text-esi-blue" />
            ) : state === 'error' ? (
              <CircleAlert aria-hidden size={36} className="mx-auto text-esi-blue" />
            ) : (
              <LockKeyhole aria-hidden size={36} className="mx-auto text-esi-blue" />
            )}
            <h2 id="customer-access-title" className="mt-4 text-xl font-semibold text-esi-navy">
              {t(
                state === 'loading'
                  ? 'customerTicket.loading'
                  : state === 'confirmation_required'
                    ? 'customerTicket.confirmTitle'
                    : state === 'error'
                      ? 'customerTicket.loadError'
                      : state === 'expired'
                        ? 'customerTicket.expiredTitle'
                        : state === 'not_found'
                          ? 'customerTicket.unavailableTitle'
                          : 'customerTicket.accessTitle',
              )}
            </h2>
            <p
              role={state === 'error' ? 'alert' : state === 'loading' ? 'status' : undefined}
              className="mx-auto mt-3 max-w-[65ch] text-sm text-esi-muted"
            >
              {t(
                state === 'loading'
                  ? 'customerTicket.loadingHelp'
                  : state === 'confirmation_required'
                    ? 'customerTicket.confirmHelp'
                    : state === 'error'
                      ? 'customerTicket.loadErrorHelp'
                      : state === 'expired'
                        ? 'customerTicket.expiredHelp'
                        : 'customerTicket.accessHelp',
              )}
            </p>
            <CustomerTicketAccess />
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {state === 'error' && workspace.retry && (
                <Button onClick={workspace.retry} className="cursor-pointer">
                  {t('customerTicket.retry')}
                </Button>
              )}
              <Button to="/contact" variant="outline">
                {t('cta.contact')}
              </Button>
            </div>
          </section>
        ) : (
          <>
            {(workspace.accessExpired || workspace.stale) && (
              <div role="status" className={`${panel} mb-5`}>
                <p className="text-sm text-esi-blue">
                  {t(
                    workspace.accessExpired
                      ? 'customerTicket.sessionExpiredDraft'
                      : 'customerTicket.refreshFailed',
                  )}
                </p>
                {!workspace.accessExpired && workspace.retry && (
                  <Button
                    type="button"
                    onClick={workspace.retry}
                    size="sm"
                    variant="outline"
                    className="mt-3 cursor-pointer"
                  >
                    {t('customerTicket.retry')}
                  </Button>
                )}
              </div>
            )}
            <section className={`${panel} mb-5`} aria-labelledby="customer-ticket-subject">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-esi-blue">{ticket.reference}</p>
                <span className="rounded-sm bg-esi-blue/10 px-3 py-1.5 text-sm font-semibold text-esi-blue">
                  {t(status.label)}
                </span>
              </div>
              <h2
                id="customer-ticket-subject"
                className="mt-4 text-xl font-semibold [overflow-wrap:anywhere] text-esi-navy sm:text-2xl"
              >
                {ticket.subject}
              </h2>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-esi-border pt-4">
                <p className="max-w-[70ch] text-sm text-esi-muted">{t(status.description)}</p>
                {ticket.status === 'waiting_customer' && workspace.reply && (
                  <Button href="#customer-ticket-reply" size="sm">
                    {t('customerTicket.replyHeading')}
                  </Button>
                )}
              </div>
            </section>
            <nav
              aria-label={t('customerTicket.navigation')}
              className="mb-5 flex flex-wrap gap-3 text-sm font-semibold text-esi-blue"
            >
              <a
                href="#customer-conversation"
                className="inline-flex min-h-11 items-center hover:underline"
              >
                {t('customerTicket.conversation')}
              </a>
              <a
                href="#customer-original-issue"
                className="inline-flex min-h-11 items-center hover:underline"
              >
                {t('customerTicket.originalIssue')}
              </a>
            </nav>
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="min-w-0 space-y-6">
                <CustomerTicketConversation key={ticket.reference} ticket={ticket} />
                <section className={panel} aria-labelledby="customer-original-issue">
                  <SectionTitle
                    id="customer-original-issue"
                    title={t('customerTicket.originalIssue')}
                    spacing="compact"
                  />
                  <p className="[overflow-wrap:anywhere] whitespace-pre-wrap text-esi-text">
                    {ticket.description}
                  </p>
                  <CustomerTicketImages images={ticket.images} />
                </section>
              </div>
              <aside className={panel} aria-labelledby="customer-ticket-info">
                <SectionTitle
                  id="customer-ticket-info"
                  title={t('customerTicket.ticketInfo')}
                  spacing="compact"
                />
                <dl className="space-y-5 text-sm">
                  {[
                    {
                      label: t('customerTicket.createdAt'),
                      value: formatTicketTime(ticket.createdAt, lang),
                    },
                    {
                      label: t('customerTicket.updatedAt'),
                      value: formatTicketTime(ticket.lastPublicActivityAt, lang),
                    },
                    {
                      label: t('serviceTicket.system'),
                      value: service ? l(service.name) : t('serviceTicket.otherSystem'),
                    },
                    {
                      label: t('serviceTicket.impact'),
                      value: impact ? (
                        <span
                          className={`inline-flex rounded-sm px-2.5 py-1 font-semibold ${impactClasses[impact.tone]}`}
                        >
                          {t(impact.label)}
                        </span>
                      ) : (
                        t('serviceTicket.notProvided')
                      ),
                    },
                    { label: t('serviceTicket.contactName'), value: ticket.contact.name },
                    { label: t('serviceTicket.company'), value: ticket.contact.company },
                    { label: t('serviceTicket.email'), value: ticket.contact.email },
                    {
                      label: t('customerTicket.site'),
                      value: ticket.contact.site || t('serviceTicket.notProvided'),
                    },
                  ].map((item) => (
                    <div key={item.label}>
                      <dt className="text-esi-muted">{item.label}</dt>
                      <dd className="mt-1.5 font-medium [overflow-wrap:anywhere] text-esi-navy">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </aside>
            </div>
          </>
        )}
      </Reveal>
    </CustomerTicketShell>
  )
}
