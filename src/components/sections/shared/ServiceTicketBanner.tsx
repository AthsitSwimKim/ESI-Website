import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { serviceTicketBanner } from '@/data/contact'
import { useT } from '@/i18n'

/** The artwork's empty oval holds the action; phones get a full-size action below it. */
export function ServiceTicketBanner() {
  const { t, l } = useT()
  const [pressed, setPressed] = useState(false)
  const actionProps = serviceTicketBanner.url.startsWith('/')
    ? { to: serviceTicketBanner.url }
    : { href: serviceTicketBanner.url }
  const interactionProps = {
    'data-pressed': pressed,
    onPointerDown: () => setPressed(true),
    onPointerUp: () => setPressed(false),
    onPointerCancel: () => setPressed(false),
    onPointerLeave: () => setPressed(false),
    onBlur: () => setPressed(false),
  }

  return (
    <div>
      <div className="relative">
        <img
          src={serviceTicketBanner.image}
          alt={l(serviceTicketBanner.alt)}
          width={serviceTicketBanner.width}
          height={serviceTicketBanner.height}
          className="h-auto w-full"
        />
        <div className="absolute top-[45.2%] left-[85.2%] hidden h-[16.8%] min-h-11 w-[22.6%] -translate-x-1/2 -translate-y-1/2 md:block">
          <Button
            {...actionProps}
            {...interactionProps}
            variant="primary"
            className="h-full! w-full cursor-pointer rounded-full! px-2! text-[clamp(0.75rem,1.5vw,1.25rem)] active:bg-esi-navy data-[pressed=true]:bg-esi-navy!"
          >
            {t('contact.reportIssue')}
          </Button>
        </div>
      </div>
      <div className="mt-4 md:hidden">
        <Button
          {...actionProps}
          {...interactionProps}
          variant="primary"
          className="w-full cursor-pointer active:bg-esi-navy data-[pressed=true]:bg-esi-navy!"
        >
          {t('contact.reportIssue')}
        </Button>
      </div>
    </div>
  )
}
