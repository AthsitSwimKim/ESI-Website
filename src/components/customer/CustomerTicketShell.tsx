import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import logo from '@/assets/logo/esi-logo.png'
import { LangSwitch } from '@/components/ui/LangSwitch'
import { Seo } from '@/components/ui/Seo'
import { Button } from '@/components/ui/Button'
import { company } from '@/data/company'
import { useT } from '@/i18n'

export function CustomerTicketShell({ children }: { children: ReactNode }) {
  const { t } = useT()
  const location = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])
  return (
    <div className="min-h-screen bg-esi-light">
      <Seo
        title={`${t('customerTicket.title')} | ESI`}
        description={t('customerTicket.description')}
        path={location.pathname}
        noIndex
      />
      <a
        href="#customer-ticket-main"
        className="sr-only focus:not-sr-only focus:block focus:bg-white focus:p-3"
      >
        {t('a11y.skipToContent')}
      </a>
      <header className="border-t-[3px] border-b border-t-esi-blue border-b-esi-border bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 py-5 lg:px-8">
          <Link to="/" aria-label={t('nav.home')}>
            <img
              src={logo}
              alt={company.shortName}
              width={140}
              height={48}
              className="h-auto w-28 sm:w-32"
            />
          </Link>
          <div className="flex flex-wrap items-center gap-4">
            <LangSwitch />
            <Button to="/contact" variant="outline" size="sm" icon={null}>
              {t('cta.contact')}
            </Button>
          </div>
        </div>
      </header>
      <main id="customer-ticket-main" className="mx-auto max-w-[1280px] px-5 py-8 lg:px-8 lg:py-10">
        {children}
      </main>
      <footer className="border-t border-esi-border bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-6 text-sm lg:px-8">
          <p className="text-esi-muted">{t('customerTicket.needHelp')}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 font-semibold text-esi-blue">
            <a href={`tel:${company.phoneHref}`}>{company.phone}</a>
            <a href={`mailto:${company.email}`}>{company.email}</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
