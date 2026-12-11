import { ImageViewer } from '@/components/ui/ImageViewer'
import type { CustomerTicketImage } from '@/data/customerTicket'
import { useT } from '@/i18n'

export function CustomerTicketImages({
  images,
  chat = false,
}: {
  images: readonly CustomerTicketImage[]
  chat?: boolean
}) {
  const { t } = useT()
  if (!images.length) return null
  return (
    <ul
      className={
        chat
          ? `mt-2 grid gap-2 ${images.length === 1 ? 'max-w-64 grid-cols-1' : 'grid-cols-2'}`
          : 'mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3'
      }
    >
      {images.map((image) => (
        <li
          key={image.id}
          className={`min-w-0 overflow-hidden border border-esi-border bg-white ${chat ? 'rounded-xl' : 'rounded-sm'}`}
        >
          <ImageViewer
            src={image.url}
            caption={image.name}
            width={image.width}
            height={image.height}
            label={t('customerTicket.viewImage').replace('{name}', image.name)}
            className="block w-full"
          >
            <img
              src={image.url}
              alt={image.name}
              width={image.width}
              height={image.height}
              className={`${chat ? 'h-28 sm:h-36' : 'h-32'} w-full bg-esi-light object-contain`}
            />
          </ImageViewer>
          <p
            className={`${chat ? 'px-2 py-1.5' : 'p-3'} text-xs [overflow-wrap:anywhere] text-esi-muted`}
          >
            {image.name}
          </p>
        </li>
      ))}
    </ul>
  )
}
