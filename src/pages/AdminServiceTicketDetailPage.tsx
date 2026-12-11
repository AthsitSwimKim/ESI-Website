import { ArrowLeft, CircleAlert, SearchX } from 'lucide-react'
import type { ReactNode } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { AdminTicketShell } from '@/components/admin/AdminTicketShell'
import { AdminTicketManagement } from '@/components/admin/AdminTicketManagement'
import { AdminTicketDraftProvider } from '@/components/admin/AdminTicketDraftProvider'
import { AdminTicketReply } from '@/components/admin/AdminTicketReply'
import { CustomerTicketConversation } from '@/components/customer/CustomerTicketConversation'
import { AdminTicketStatusBadge } from '@/components/admin/AdminTicketStatusBadge'
import { AdminTicketImpactBadge } from '@/components/admin/AdminTicketImpactBadge'
import { Button } from '@/components/ui/Button'
import { ImageViewer } from '@/components/ui/ImageViewer'
import { Reveal } from '@/components/ui/Reveal'
import { SectionTitle } from '@/components/ui/SectionTitle'
import {
  adminTicketDetailSections,
  adminTicketEventLabels,
  adminTicketStatuses,
  type AdminTicketEntry,
} from '@/data/adminServiceTickets'
import { services } from '@/data/services'
import { ticketContactFields, ticketImpactOptions } from '@/data/serviceTicket'
import { useT } from '@/i18n'
import { formatTicketTime, ticketListReturnPath } from '@/lib/adminServiceTickets'
import { useAdminTicketWorkspace } from '@/lib/adminTicketWorkspace'

function TicketData({
  rows,
  columns = false,
}: {
  rows: { label: string; value: ReactNode }[]
  columns?: boolean
}) {
  return (
    <dl className={columns ? 'grid gap-x-8 gap-y-5 sm:grid-cols-2' : 'space-y-5'}>
      {rows.map((row) => (
        <div key={row.label} className="min-w-0">
          <dt className="text-sm font-semibold text-esi-muted">{row.label}</dt>
          <dd className="mt-2 [overflow-wrap:anywhere] whitespace-pre-wrap text-esi-navy">
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function TicketEntries({
  entries,
  empty,
}: {
  entries: readonly AdminTicketEntry[]
  empty: string
}) {
  const { lang, t } = useT()
  return entries.length ? (
    <ol className="space-y-5">
      {entries.map((entry) => (
        <li key={entry.id} className="border-l-2 border-esi-border pl-4">
          <p className="text-sm font-semibold text-esi-navy">{entry.author}</p>
          <p className="mt-1 text-xs text-esi-muted">{formatTicketTime(entry.createdAt, lang)}</p>
          <p className="mt-3 [overflow-wrap:anywhere] whitespace-pre-wrap text-esi-text">
            {entry.type
              ? t(
                  adminTicketEventLabels[entry.type as keyof typeof adminTicketEventLabels] ||
                    'adminTickets.activityUpdated',
                )
              : entry.body}
          </p>
          {entry.details?.status && (
            <p className="mt-2 text-sm text-esi-muted">
              {t('adminTickets.status')}:{' '}
              {t(
                adminTicketStatuses.find((item) => item.value === entry.details!.status!.before)
                  ?.label || 'adminTickets.statusNew',
              )}{' '}
              →{' '}
              {t(
                adminTicketStatuses.find((item) => item.value === entry.details!.status!.after)
                  ?.label || 'adminTickets.statusNew',
              )}
            </p>
          )}
          {entry.details?.impact && (
            <p className="mt-2 text-sm text-esi-muted">
              {t('serviceTicket.impact')}:{' '}
              {t(
                ticketImpactOptions.find((item) => item.value === entry.details!.impact!.before)
                  ?.label || 'serviceTicket.impactQuestion',
              )}{' '}
              →{' '}
              {t(
                ticketImpactOptions.find((item) => item.value === entry.details!.impact!.after)
                  ?.label || 'serviceTicket.impactQuestion',
              )}
            </p>
          )}
          {entry.details?.reason && (
            <p className="mt-2 text-sm [overflow-wrap:anywhere] whitespace-pre-wrap text-esi-muted">
              {entry.details.reason}
            </p>
          )}
        </li>
      ))}
    </ol>
  ) : (
    <p className="text-sm text-esi-muted">{empty}</p>
  )
}

/** Product detail view; records and write permissions are supplied by the workspace. */
export function AdminServiceTicketDetailPage(
  props: { recordId?: string; notice?: ReactNode } = {},
) {
  return (
    <AdminTicketDraftProvider>
      <AdminTicketDetailContent {...props} />
    </AdminTicketDraftProvider>
  )
}
function AdminTicketDetailContent({
  recordId,
  notice,
}: { recordId?: string; notice?: ReactNode } = {}) {
  const { t, l, lang } = useT()
  const { ticketId: routeTicketId } = useParams()
  const ticketId = recordId || routeTicketId
  const location = useLocation()
  const backPath = ticketListReturnPath(location.state)
  const workspace = useAdminTicketWorkspace()
  const ticket =
    workspace.phase === 'ready' ? workspace.tickets.find((item) => item.id === ticketId) : undefined
  const service = ticket && services.find((item) => item.slug === ticket.system)
  const impact = ticket && ticketImpactOptions.find((item) => item.value === ticket.impact)
  const missing = t('serviceTicket.notProvided')
  const panel = 'rounded-sm border border-esi-border bg-white p-5 sm:p-6'
  return (
    <AdminTicketShell
      title={t('adminTickets.detailTitle')}
      path={location.pathname}
      subtitle={ticket?.number}
      action={
        <Button to={backPath} variant="outline" leadingIcon={<ArrowLeft size={16} />} icon={null}>
          {t('adminTickets.backList')}
        </Button>
      }
    >
      {notice}
      <Reveal immediate delay={0.1}>
        {workspace.phase === 'loading' ? (
          <p role="status" className={`${panel} py-14 text-center text-sm text-esi-muted`}>
            {t('adminTickets.loading')}
          </p>
        ) : workspace.phase === 'error' ? (
          <div className={`${panel} py-12 text-center`}>
            <CircleAlert aria-hidden size={36} className="mx-auto text-esi-blue" />
            <p role="alert" className="mt-4 text-sm text-esi-muted">
              {t('adminTickets.loadError')}
            </p>
            {workspace.retry && (
              <Button onClick={workspace.retry} className="mt-5 cursor-pointer">
                {t('admin.retry')}
              </Button>
            )}
          </div>
        ) : !ticket ? (
          <section className={`${panel} py-14 text-center`} aria-labelledby="ticket-not-found">
            <SearchX aria-hidden size={40} className="mx-auto text-esi-muted" />
            <h2 id="ticket-not-found" className="mt-5 text-lg font-semibold text-esi-navy">
              {t('adminTickets.notFoundTitle')}
            </h2>
            <p className="mt-2 text-sm text-esi-muted">{t('adminTickets.notFoundNote')}</p>
            <Button to={backPath} className="mt-6">
              {t('adminTickets.backList')}
            </Button>
          </section>
        ) : (
          <>
            {(workspace.accessLost || workspace.stale) && (
              <div role="status" className={`${panel} mb-4`}>
                <p className="text-sm text-esi-blue">
                  {t(
                    workspace.accessLost
                      ? 'adminTickets.accessLostDraft'
                      : 'customerTicket.refreshFailed',
                  )}
                </p>
                {workspace.retry && (
                  <Button
                    type="button"
                    onClick={workspace.retry}
                    size="sm"
                    variant="outline"
                    className="mt-3 cursor-pointer"
                  >
                    {t('admin.retry')}
                  </Button>
                )}
              </div>
            )}
            <section className={`${panel} mb-4`} aria-labelledby="ticket-summary-title">
              <div className="flex flex-col items-start justify-between gap-5 sm:flex-row">
                <SectionTitle
                  id="ticket-summary-title"
                  title={ticket.subject || missing}
                  spacing="none"
                  className="w-full min-w-0 [overflow-wrap:anywhere] sm:flex-1"
                />
                <div className="flex flex-wrap gap-2">
                  <AdminTicketStatusBadge status={ticket.status} />
                  <AdminTicketImpactBadge impact={ticket.impact} />
                </div>
              </div>
              <dl className="mt-6 grid gap-5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-esi-muted">{t('adminTickets.createdAt')}</dt>
                  <dd className="mt-1 font-medium text-esi-navy">
                    {formatTicketTime(ticket.createdAt, lang) || missing}
                  </dd>
                </div>
                <div>
                  <dt className="text-esi-muted">{t('adminTickets.assignee')}</dt>
                  <dd className="mt-1 font-medium [overflow-wrap:anywhere] text-esi-navy">
                    {ticket.assignee?.name || t('adminTickets.unassigned')}
                  </dd>
                </div>
              </dl>
            </section>
            <nav
              aria-label={t('adminTickets.detailNavigation')}
              className="mb-6 flex flex-wrap gap-2"
            >
              {adminTicketDetailSections.map(({ id, label }) => (
                <a
                  key={id}
                  href={`#${id}`}
                  className="inline-flex min-h-11 items-center rounded-sm border border-esi-border bg-white px-3 py-2 text-sm font-semibold text-esi-blue transition-colors hover:border-esi-blue hover:bg-esi-light"
                >
                  {t(label)}
                </a>
              ))}
            </nav>
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
              <div className="min-w-0 space-y-6">
                {ticket.messages && (
                  <CustomerTicketConversation
                    key={ticket.id}
                    ticket={{ messages: ticket.messages }}
                    viewer="team"
                  >
                    <AdminTicketReply key={ticket.id} ticket={ticket} />
                  </CustomerTicketConversation>
                )}
                <section className={panel} aria-labelledby="ticket-admin-issue">
                  <SectionTitle
                    id="ticket-admin-issue"
                    title={t('serviceTicket.issueHeading')}
                    spacing="compact"
                  />
                  <TicketData
                    rows={[
                      {
                        label: t('serviceTicket.system'),
                        value: service ? l(service.name) : t('serviceTicket.otherSystem'),
                      },
                      {
                        label: t('serviceTicket.impact'),
                        value: impact ? <AdminTicketImpactBadge impact={ticket.impact} /> : missing,
                      },
                      { label: t('serviceTicket.details'), value: ticket.details || missing },
                    ]}
                  />
                </section>
                <section className={panel} aria-labelledby="ticket-admin-contact">
                  <SectionTitle
                    id="ticket-admin-contact"
                    title={t('serviceTicket.contactHeading')}
                    spacing="compact"
                  />
                  <TicketData
                    columns
                    rows={ticketContactFields.map((field) => ({
                      label: t(field.name === 'site' ? 'adminTickets.siteLabel' : field.label),
                      value: ticket.contact[field.name] || missing,
                    }))}
                  />
                </section>
                <section className={panel} aria-labelledby="ticket-admin-images">
                  <SectionTitle
                    id="ticket-admin-images"
                    title={t('adminTickets.images')}
                    spacing="compact"
                    action={
                      <span className="text-sm text-esi-muted">
                        {t('adminTickets.attachedImageCount').replace(
                          '{count}',
                          String(ticket.images.length),
                        )}
                      </span>
                    }
                  />
                  {ticket.images.length ? (
                    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                      {ticket.images.map((image) => (
                        <li
                          key={image.id}
                          className="min-w-0 overflow-hidden rounded-sm border border-esi-border"
                        >
                          <ImageViewer
                            src={image.url}
                            caption={image.name}
                            label={t('adminTickets.viewImage').replace('{name}', image.name)}
                            width={image.width}
                            height={image.height}
                            className="block w-full"
                          >
                            <img
                              src={image.url}
                              alt={image.name}
                              width={image.width}
                              height={image.height}
                              className="h-36 w-full bg-esi-light object-contain"
                            />
                          </ImageViewer>
                          <p className="p-3 text-xs [overflow-wrap:anywhere] text-esi-muted">
                            {image.name}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-esi-muted">{t('serviceTicket.noImages')}</p>
                  )}
                </section>
                <section className={panel} aria-labelledby="ticket-admin-notes">
                  <SectionTitle
                    id="ticket-admin-notes"
                    title={t('adminTickets.internalNote')}
                    spacing="compact"
                  />
                  <TicketEntries entries={ticket.notes} empty={t('adminTickets.noNotes')} />
                </section>
              </div>
              <aside className="space-y-6">
                <AdminTicketManagement key={ticket.id} ticket={ticket} />
                <section className={panel} aria-labelledby="ticket-admin-history">
                  <SectionTitle
                    id="ticket-admin-history"
                    title={t('adminTickets.history')}
                    spacing="compact"
                  />
                  <TicketEntries entries={ticket.activity} empty={t('adminTickets.noHistory')} />
                </section>
              </aside>
            </div>
          </>
        )}
      </Reveal>
    </AdminTicketShell>
  )
}
