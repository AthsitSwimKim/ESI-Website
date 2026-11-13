import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

import logo from '@/assets/logo/esi-logo.png'
import { AdminAccountMenu } from '@/components/admin/AdminAccountMenu'
import { LangSwitch } from '@/components/ui/LangSwitch'
import { Reveal } from '@/components/ui/Reveal'
import { Seo } from '@/components/ui/Seo'
import { company } from '@/data/company'
import { useT } from '@/i18n'

/** Ticket-only chrome beneath the existing authenticated Admin layout. */
export function AdminTicketShell({
  title,
  path,
  children,
  action,
  subtitle,
}: {
  title: string
  path: string
  children: ReactNode
  action?: ReactNode
  subtitle?: string
}) {
  const { t } = useT()
  return (
    <div className="min-h-screen bg-esi-light">
      <Seo title={`${title} | ESI`} description={t('adminTickets.description')} path={path} />
      <meta name="robots" content="noindex, nofollow, noarchive" />
      <a
        href="#ticket-admin-main"
        className="sr-only focus:not-sr-only focus:block focus:bg-white focus:p-3"
      >
        {t('a11y.skipToContent')}
      </a>
      <header className="border-b border-esi-border bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-5 py-5 lg:px-8">
          <div className="flex items-center gap-5">
            <img
              src={logo}
              alt={company.shortName}
              width={140}
              height={48}
              className="h-auto w-24 sm:w-32"
            />
            <span className="hidden border-l border-esi-border pl-5 text-sm font-medium text-esi-muted sm:block">
              {t('adminTickets.workspace')}
            </span>
          </div>
          <div className="flex max-w-full min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-2">
            <LangSwitch />
            <AdminAccountMenu />
          </div>
        </div>
      </header>
      <main id="ticket-admin-main" className="mx-auto max-w-[1600px] px-5 py-7 lg:px-8 lg:py-10">
        <Reveal immediate>
          <Link
            to="/admin-portal-update/"
            className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-esi-blue hover:underline"
          >
            <ArrowLeft aria-hidden size={16} />
            {t('adminTickets.backProjects')}
          </Link>
          <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
            <div className="min-w-0">
              <h1 className="display-title text-3xl text-esi-blue">{title}</h1>
              <span aria-hidden className="mt-3 block h-[3px] w-10 bg-esi-blue" />
              <p className="mt-[18px] max-w-[75ch] text-sm leading-relaxed [overflow-wrap:anywhere] text-esi-muted">
                {subtitle || t('adminTickets.intro')}
              </p>
            </div>
            {action && <div className="flex flex-wrap gap-3">{action}</div>}
          </div>
        </Reveal>
        {children}
      </main>
    </div>
  )
}
