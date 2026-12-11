import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  CustomerTicketMessage,
  CustomerTicketReplyDraft,
  CustomerTicketStatus,
} from '@/data/customerTicket'
import { createCustomerTicketExample } from '@/data/customerTicketExample'
import { CustomerTicketWorkspaceContext } from '@/lib/customerTicketWorkspace'
import { useT } from '@/i18n'
import { CustomerTicketPage } from '@/pages/CustomerTicketPage'

/** Memory-only review route, excluded from production. Submitted images have their own URLs. */
export function CustomerTicketExamplePage() {
  const { lang } = useT()
  const base = useMemo(() => createCustomerTicketExample(lang), [lang])
  const [status, setStatus] = useState<CustomerTicketStatus>('waiting_customer')
  const [messages, setMessages] = useState<CustomerTicketMessage[]>([])
  const [pending, setPending] = useState(false)
  const sequence = useRef(0)
  const urls = useRef(new Set<string>())
  const alive = useRef(true)
  const statusRef = useRef(status)
  useEffect(() => {
    statusRef.current = status
  }, [status])
  useEffect(() => {
    const owned = urls.current
    alive.current = true
    return () => {
      alive.current = false
      for (const url of owned) URL.revokeObjectURL(url)
      owned.clear()
    }
  }, [])
  const reply = useCallback(
    async (draft: CustomerTicketReplyDraft) => {
      setPending(true)
      try {
        await new Promise((resolve) => setTimeout(resolve, 250))
        if (!alive.current || statusRef.current === 'closed') throw new Error('Reply unavailable')
        const id = `example-customer-reply-${++sequence.current}`
        const createdAt = new Date().toISOString()
        const images = draft.images.map(({ file, width, height }, index) => {
          const url = URL.createObjectURL(file)
          urls.current.add(url)
          return { id: `${id}-image-${index}`, name: file.name, url, width, height }
        })
        setMessages((previous) => [
          ...previous,
          {
            id,
            author: 'customer',
            authorName: base.contact.name,
            body: draft.body,
            createdAt,
            images,
          },
        ])
        setStatus((previous) => (previous === 'waiting_customer' ? 'in_progress' : previous))
        return { messageId: id }
      } finally {
        if (alive.current) setPending(false)
      }
    },
    [base.contact.name],
  )
  const ticket = {
    ...base,
    status,
    messages: [...base.messages, ...messages],
    lastPublicActivityAt: messages.at(-1)?.createdAt || base.lastPublicActivityAt,
  }
  return (
    <CustomerTicketWorkspaceContext value={{ phase: 'ready', ticket, example: true, reply }}>
      <CustomerTicketPage exampleControls={{ status, pending, setStatus }} />
    </CustomerTicketWorkspaceContext>
  )
}
