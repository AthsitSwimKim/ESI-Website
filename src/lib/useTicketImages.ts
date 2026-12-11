import { useEffect, useRef, useState } from 'react'

import { ticketImageLimits } from '@/data/serviceTicket'

export interface TicketImage {
  id: string
  file: File
  url: string
  width: number
  height: number
}

type ImageError =
  | 'serviceTicket.imageCountError'
  | 'serviceTicket.imageTypeError'
  | 'serviceTicket.imageSizeError'
  | 'serviceTicket.imageReadError'

/** Browser-only originals and blob previews. All owned URLs are revoked on exit. */
export function useTicketImages() {
  const [images, setImages] = useState<TicketImage[]>([])
  const [error, setError] = useState<ImageError | null>(null)
  const [reading, setReading] = useState(false)
  const current = useRef<TicketImage[]>([])
  const urls = useRef(new Set<string>())
  const mounted = useRef(true)
  const busy = useRef(false)
  const sequence = useRef(0)

  useEffect(() => {
    const ownedUrls = urls.current
    mounted.current = true
    return () => {
      mounted.current = false
      for (const url of ownedUrls) URL.revokeObjectURL(url)
      ownedUrls.clear()
    }
  }, [])

  async function add(files: File[]) {
    if (!files.length || busy.current) return
    setError(null)
    if (current.current.length + files.length > ticketImageLimits.count) {
      setError('serviceTicket.imageCountError')
      return
    }
    for (const file of files) {
      if (!ticketImageLimits.mimeTypes.includes(file.type)) {
        setError('serviceTicket.imageTypeError')
        return
      }
      if (file.size === 0 || file.size > ticketImageLimits.bytes) {
        setError('serviceTicket.imageSizeError')
        return
      }
    }
    busy.current = true
    setReading(true)
    const batchUrls: string[] = []
    try {
      const batch: TicketImage[] = []
      for (const file of files) {
        const url = URL.createObjectURL(file)
        urls.current.add(url)
        batchUrls.push(url)
        const dimensions = await new Promise<{ width: number; height: number }>(
          (resolve, reject) => {
            const image = new Image()
            image.onload = () =>
              image.naturalWidth && image.naturalHeight
                ? resolve({ width: image.naturalWidth, height: image.naturalHeight })
                : reject(new Error('Invalid image'))
            image.onerror = () => reject(new Error('Invalid image'))
            image.src = url
          },
        )
        if (!mounted.current) return
        // Local preview IDs are not credentials. This also works on HTTP LAN previews.
        batch.push({ id: `ticket-image-${++sequence.current}`, file, url, ...dimensions })
      }
      current.current = [...current.current, ...batch]
      setImages(current.current)
    } catch {
      for (const url of batchUrls) {
        URL.revokeObjectURL(url)
        urls.current.delete(url)
      }
      if (mounted.current) setError('serviceTicket.imageReadError')
    } finally {
      busy.current = false
      if (mounted.current) setReading(false)
    }
  }

  function remove(id: string) {
    if (busy.current) return
    const image = current.current.find((item) => item.id === id)
    if (!image) return
    URL.revokeObjectURL(image.url)
    urls.current.delete(image.url)
    current.current = current.current.filter((item) => item.id !== id)
    setImages(current.current)
    setError(null)
  }

  function clear() {
    if (busy.current) return
    for (const url of urls.current) URL.revokeObjectURL(url)
    urls.current.clear()
    current.current = []
    setImages([])
    setError(null)
  }

  return { images, error, reading, add, remove, clear }
}
