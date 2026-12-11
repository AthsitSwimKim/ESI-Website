import { ImagePlus, Trash2 } from 'lucide-react'
import { useRef } from 'react'

import { Button } from '@/components/ui/Button'
import { ticketImageLimits } from '@/data/serviceTicket'
import { useT } from '@/i18n'
import type { useTicketImages } from '@/lib/useTicketImages'

/** The same selected originals are shown in the form and its read-only review. */
export function TicketImageAttachments({
  attachments,
  readOnly = false,
  helpText,
}: {
  attachments: ReturnType<typeof useTicketImages>
  readOnly?: boolean
  helpText?: string
}) {
  const { t } = useT()
  const input = useRef<HTMLInputElement>(null)
  const { images, error, reading, add, remove } = attachments
  const help = (helpText || t('serviceTicket.imageHelp'))
    .replace('{count}', String(ticketImageLimits.count))
    .replace('{size}', String(ticketImageLimits.bytes / 1024 / 1024))

  return (
    <section
      className="mt-8 border-t border-esi-border pt-6"
      aria-label={t('serviceTicket.attachments')}
    >
      <h3 className="text-sm font-semibold text-esi-navy">{t('serviceTicket.attachments')}</h3>
      {!readOnly && (
        <>
          <p id="ticket-images-help" className="mt-2 text-sm text-esi-muted">
            {help}
          </p>
          <input
            ref={input}
            type="file"
            accept={ticketImageLimits.accept}
            multiple
            hidden
            aria-label={t('serviceTicket.chooseImages')}
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              event.target.value = ''
              void add(files)
            }}
          />
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Button
              type="button"
              variant="outline"
              icon={null}
              leadingIcon={<ImagePlus size={18} />}
              onClick={() => input.current?.click()}
              disabled={reading || images.length >= ticketImageLimits.count}
              aria-describedby="ticket-images-help"
              className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t(reading ? 'serviceTicket.readingImages' : 'serviceTicket.chooseImages')}
            </Button>
            <p role="status" className="text-sm text-esi-muted">
              {t('serviceTicket.imageCount')
                .replace('{count}', String(images.length))
                .replace('{max}', String(ticketImageLimits.count))}
            </p>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm font-medium text-esi-blue">
              {t(error)
                .replace('{count}', String(ticketImageLimits.count))
                .replace('{size}', String(ticketImageLimits.bytes / 1024 / 1024))}
            </p>
          )}
        </>
      )}
      {images.length ? (
        <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {images.map((image) => (
            <li
              key={image.id}
              className="min-w-0 overflow-hidden rounded-[4px] border border-esi-border"
            >
              <img
                src={image.url}
                alt={image.file.name}
                width={image.width}
                height={image.height}
                className="h-32 w-full bg-esi-light object-contain"
              />
              <div className="p-3">
                <p className="text-xs [overflow-wrap:anywhere] text-esi-muted">{image.file.name}</p>
                {!readOnly && (
                  <button
                    type="button"
                    disabled={reading}
                    onClick={() => remove(image.id)}
                    aria-label={t('serviceTicket.removeImageNamed').replace(
                      '{name}',
                      image.file.name,
                    )}
                    className="mt-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-esi-blue hover:underline disabled:cursor-not-allowed"
                  >
                    <Trash2 aria-hidden size={16} />
                    {t('serviceTicket.removeImage')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : readOnly ? (
        <p className="mt-2 text-sm text-esi-muted">{t('serviceTicket.noImages')}</p>
      ) : null}
    </section>
  )
}
