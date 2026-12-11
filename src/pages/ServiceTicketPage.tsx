import { ArrowLeft, CheckCircle2, ClipboardCheck, Headset, Info, Mail, Phone } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useBlocker } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { PageHero } from '@/components/ui/PageHero'
import { Reveal } from '@/components/ui/Reveal'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Seo } from '@/components/ui/Seo'
import { TicketImageAttachments } from '@/components/sections/shared/TicketImageAttachments'
import { company } from '@/data/company'
import { pageHeroes } from '@/data/pages'
import { pageTitle } from '@/data/seo'
import { services } from '@/data/services'
import {
  emptyTicketDraft,
  ticketContactFields,
  ticketImpactOptions,
  type TicketDraft,
} from '@/data/serviceTicket'
import { useT } from '@/i18n'
import { useTicketImages } from '@/lib/useTicketImages'
import { TicketApiError, ticketApi, ticketCommandKeys, type TicketReceipt } from '@/lib/ticketApi'

function IntakeDraftGuard({ dirty, sending }: { dirty: boolean; sending: boolean }) {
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
    const prevent = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', prevent)
    return () => window.removeEventListener('beforeunload', prevent)
  }, [dirty, sending])
  return null
}

/** Public intake, server validation and an idempotent confirmation after review. */
export function ServiceTicketPage() {
  const { t, l } = useT()
  const [draft, setDraft] = useState<TicketDraft>({ ...emptyTicketDraft })
  const [reviewing, setReviewing] = useState(false)
  const [sending, setSending] = useState(false)
  const [receipt, setReceipt] = useState<TicketReceipt>()
  const [submitError, setSubmitError] = useState<'error' | 'rate' | 'invalid' | null>(null)
  const inFlight = useRef(false)
  const commandKeys = useRef(ticketCommandKeys())
  const attachments = useTicketImages()
  const formRef = useRef<HTMLFormElement>(null)
  const reviewRef = useRef<HTMLDivElement>(null)
  const fieldClass =
    'mt-2 block min-h-12 w-full rounded-[4px] border border-esi-border bg-white px-3 py-2.5 text-base text-esi-text transition-colors hover:border-esi-blue'

  useEffect(() => {
    if (reviewing) reviewRef.current?.focus()
  }, [reviewing])

  function update(name: keyof TicketDraft, value: string) {
    setSubmitError(null)
    setDraft((current) => ({ ...current, [name]: value }))
  }

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setReviewing(true)
  }

  function edit() {
    if (inFlight.current) return
    setReviewing(false)
    requestAnimationFrame(() => formRef.current?.querySelector('input')?.focus())
  }

  async function submit() {
    if (inFlight.current || attachments.reading) return
    inFlight.current = true
    setSending(true)
    setSubmitError(null)
    try {
      const files = attachments.images.map((image) => image.file)
      const key = commandKeys.current(draft, files)
      const session = await ticketApi.session()
      const result = await ticketApi.intake(draft, files, key, session.csrfToken)
      setReceipt(result)
      setDraft({ ...emptyTicketDraft })
      attachments.clear()
      setReviewing(false)
      commandKeys.current = ticketCommandKeys()
      requestAnimationFrame(() => document.getElementById('ticket-receipt-title')?.focus())
    } catch (error) {
      setSubmitError(
        error instanceof TicketApiError && error.status === 429
          ? 'rate'
          : error instanceof TicketApiError && [400, 413, 415, 422].includes(error.status)
            ? 'invalid'
            : 'error',
      )
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  const selectedService = services.find((service) => service.slug === draft.system)
  const selectedImpact = ticketImpactOptions.find((option) => option.value === draft.impact)
  const reviewItems = [
    ...ticketContactFields.map((field) => ({ label: t(field.label), value: draft[field.name] })),
    {
      label: t('serviceTicket.system'),
      value: selectedService ? l(selectedService.name) : t('serviceTicket.otherSystem'),
    },
    { label: t('serviceTicket.impact'), value: selectedImpact ? t(selectedImpact.label) : '' },
    { label: t('serviceTicket.subject'), value: draft.subject },
    { label: t('serviceTicket.details'), value: draft.details },
  ]

  return (
    <>
      <IntakeDraftGuard
        dirty={
          !receipt &&
          (Object.values(draft).some((value) => !!value.trim()) ||
            !!attachments.images.length ||
            attachments.reading)
        }
        sending={sending}
      />
      <Seo
        title={pageTitle(t('serviceTicket.title'))}
        description={t('serviceTicket.lead')}
        path="/service-ticket"
        noIndex
      />
      <PageHero
        title={t('serviceTicket.title')}
        lead={t('serviceTicket.lead')}
        image={pageHeroes.contact.image}
        breadcrumb={[
          { label: t('nav.home'), to: '/' },
          { label: t('nav.contact'), to: '/contact' },
          { label: t('serviceTicket.name') },
        ]}
      />
      <section className="bg-esi-light py-10 md:py-14" aria-label={t('serviceTicket.name')}>
        <Container>
          <Reveal immediate delay={0.3}>
            <div
              role="note"
              className="mb-8 flex flex-wrap items-start gap-3 rounded-[4px] border border-esi-border bg-white p-4 text-sm text-esi-muted"
            >
              <Info aria-hidden size={20} className="mt-0.5 shrink-0 text-esi-blue" />
              <p className="min-w-0 flex-1">{t('serviceTicket.intakeNotice')}</p>
            </div>
            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="min-w-0 rounded-[4px] border border-esi-border bg-white p-5 md:p-8">
                {receipt && (
                  <div role="status">
                    <CheckCircle2 aria-hidden size={40} className="mb-5 text-esi-blue" />
                    <h2
                      id="ticket-receipt-title"
                      tabIndex={-1}
                      className="display-title text-2xl text-esi-blue outline-offset-4"
                    >
                      {t('serviceTicket.created')}
                    </h2>
                    <p className="mt-5 text-sm text-esi-muted">{t('adminTickets.ticketNumber')}</p>
                    <p className="mt-1 text-2xl font-semibold [overflow-wrap:anywhere] text-esi-navy">
                      {receipt.reference}
                    </p>
                    <p className="mt-5 text-sm leading-relaxed text-esi-muted">
                      {t('serviceTicket.createdHelp')}
                    </p>
                    <p className="mt-3 rounded-sm border border-esi-border bg-esi-light p-4 text-sm text-esi-muted">
                      {t('serviceTicket.emailDisabled')}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setReceipt(undefined)
                        requestAnimationFrame(() =>
                          formRef.current?.querySelector('input')?.focus(),
                        )
                      }}
                      className="mt-6 cursor-pointer"
                    >
                      {t('serviceTicket.newRequest')}
                    </Button>
                  </div>
                )}
                <form ref={formRef} onSubmit={review} hidden={reviewing || !!receipt}>
                  <SectionTitle title={t('serviceTicket.contactHeading')} spacing="compact" />
                  <p className="mb-6 text-sm text-esi-muted">{t('serviceTicket.requiredNote')}</p>
                  <div className="grid gap-5 sm:grid-cols-2">
                    {ticketContactFields.map((field) => (
                      <div
                        key={field.name}
                        className={field.name === 'site' ? 'sm:col-span-2' : ''}
                      >
                        <label
                          htmlFor={`ticket-${field.name}`}
                          className="text-sm font-semibold text-esi-navy"
                        >
                          {t(field.label)}{' '}
                          {field.required && (
                            <span aria-hidden className="text-esi-blue">
                              *
                            </span>
                          )}
                        </label>
                        <input
                          id={`ticket-${field.name}`}
                          name={field.name}
                          type={field.type}
                          autoComplete={field.autoComplete}
                          required={field.required}
                          maxLength={field.maxLength}
                          value={draft[field.name]}
                          onChange={(event) => update(field.name, event.target.value)}
                          className={fieldClass}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-9 border-t border-esi-border pt-8">
                    <SectionTitle title={t('serviceTicket.issueHeading')} spacing="compact" />
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="min-w-0">
                        <label
                          htmlFor="ticket-system"
                          className="text-sm font-semibold text-esi-navy"
                        >
                          {t('serviceTicket.system')} <span aria-hidden>*</span>
                        </label>
                        <select
                          id="ticket-system"
                          name="system"
                          required
                          value={draft.system}
                          onChange={(event) => update('system', event.target.value)}
                          className={fieldClass}
                        >
                          <option value="">{t('serviceTicket.selectSystem')}</option>
                          {services.map((service) => (
                            <option key={service.slug} value={service.slug}>
                              {l(service.name)}
                            </option>
                          ))}
                          <option value="other">{t('serviceTicket.otherSystem')}</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="ticket-impact"
                          className="text-sm font-semibold text-esi-navy"
                        >
                          {t('serviceTicket.impact')} <span aria-hidden>*</span>
                        </label>
                        <select
                          id="ticket-impact"
                          name="impact"
                          required
                          value={draft.impact}
                          onChange={(event) => update('impact', event.target.value)}
                          className={fieldClass}
                        >
                          <option value="">{t('serviceTicket.selectImpact')}</option>
                          {ticketImpactOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {t(option.label)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="ticket-subject"
                          className="text-sm font-semibold text-esi-navy"
                        >
                          {t('serviceTicket.subject')} <span aria-hidden>*</span>
                        </label>
                        <input
                          id="ticket-subject"
                          name="subject"
                          required
                          maxLength={180}
                          value={draft.subject}
                          onChange={(event) => update('subject', event.target.value)}
                          className={fieldClass}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="ticket-details"
                          className="text-sm font-semibold text-esi-navy"
                        >
                          {t('serviceTicket.details')} <span aria-hidden>*</span>
                        </label>
                        <textarea
                          id="ticket-details"
                          name="details"
                          required
                          rows={6}
                          maxLength={5000}
                          value={draft.details}
                          onChange={(event) => update('details', event.target.value)}
                          aria-describedby="ticket-details-help"
                          className={`${fieldClass} resize-y`}
                        />
                        <p id="ticket-details-help" className="mt-2 text-sm text-esi-muted">
                          {t('serviceTicket.detailsHelp')}
                        </p>
                      </div>
                    </div>
                  </div>
                  <TicketImageAttachments attachments={attachments} />
                  <div className="mt-8 flex flex-col gap-3 border-t border-esi-border pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <Button
                      to="/contact"
                      variant="link"
                      leadingIcon={<ArrowLeft size={16} />}
                      icon={null}
                    >
                      {t('serviceTicket.backToContact')}
                    </Button>
                    <Button
                      type="submit"
                      disabled={attachments.reading}
                      className="cursor-pointer"
                      leadingIcon={<ClipboardCheck size={18} />}
                    >
                      {t('serviceTicket.review')}
                    </Button>
                  </div>
                </form>
                {reviewing && (
                  <div
                    ref={reviewRef}
                    tabIndex={-1}
                    aria-labelledby="ticket-review-title"
                    className="outline-none"
                  >
                    <SectionTitle
                      id="ticket-review-title"
                      title={t('serviceTicket.reviewHeading')}
                      subtitle={t('serviceTicket.reviewNote')}
                      spacing="compact"
                    />
                    <dl className="divide-y divide-esi-border">
                      {reviewItems.map((item) => (
                        <div
                          key={item.label}
                          className="grid gap-1 py-4 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-6"
                        >
                          <dt className="text-sm font-semibold text-esi-muted">{item.label}</dt>
                          <dd className="min-w-0 [overflow-wrap:anywhere] whitespace-pre-wrap text-esi-text">
                            {item.value || t('serviceTicket.notProvided')}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <TicketImageAttachments attachments={attachments} readOnly />
                    <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-between">
                      <Button
                        onClick={edit}
                        disabled={sending}
                        variant="outline"
                        leadingIcon={<ArrowLeft size={16} />}
                        icon={null}
                        className="cursor-pointer"
                      >
                        {t('serviceTicket.edit')}
                      </Button>
                      <Button
                        type="button"
                        onClick={() => void submit()}
                        disabled={sending || attachments.reading}
                        className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {t(sending ? 'serviceTicket.submitting' : 'serviceTicket.submit')}
                      </Button>
                    </div>
                    {submitError && (
                      <p role="alert" className="mt-4 text-sm text-esi-blue">
                        {t(
                          submitError === 'rate'
                            ? 'serviceTicket.rateLimited'
                            : submitError === 'invalid'
                              ? 'serviceTicket.invalidSubmission'
                              : 'serviceTicket.submitError',
                        )}
                      </p>
                    )}
                  </div>
                )}
              </div>
              <aside className="space-y-6 lg:sticky lg:top-28" aria-labelledby="ticket-help-title">
                <div className="rounded-[4px] border border-esi-border bg-white p-6">
                  <Headset aria-hidden size={32} strokeWidth={1.5} className="mb-5 text-esi-blue" />
                  <SectionTitle
                    id="ticket-help-title"
                    title={t('serviceTicket.helpHeading')}
                    as="h2"
                    spacing="compact"
                  />
                  <p className="text-sm leading-relaxed text-esi-muted">
                    {t('serviceTicket.helpNote')}
                  </p>
                  <a
                    href={`tel:${company.phoneHref}`}
                    className="mt-6 flex items-center gap-3 font-semibold text-esi-blue hover:underline"
                  >
                    <Phone aria-hidden size={18} />
                    {company.phone}
                  </a>
                  <a
                    href={`mailto:${company.email}`}
                    className="mt-4 flex items-center gap-3 font-semibold text-esi-blue hover:underline"
                  >
                    <Mail aria-hidden size={18} />
                    {company.email}
                  </a>
                  <p className="mt-6 border-t border-esi-border pt-5 text-sm text-esi-muted">
                    {t('contact.hours')}
                    <br />
                    <span className="mt-1 block text-esi-text">{l(company.hours)}</span>
                  </p>
                </div>
                <div className="border-l-[3px] border-esi-blue py-1 pl-5">
                  <h2 className="font-semibold text-esi-navy">
                    {t('serviceTicket.prepareHeading')}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-esi-muted">
                    {t('serviceTicket.prepareNote')}
                  </p>
                </div>
              </aside>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  )
}
