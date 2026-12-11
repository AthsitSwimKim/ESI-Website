/** Customer-facing data only. No internal notes, staff IDs, audit, credentials or storage keys. */
export type CustomerTicketStatus = 'new' | 'in_progress' | 'waiting_customer' | 'closed'
export interface CustomerTicketImage {
  id: string
  name: string
  url: string
  width: number
  height: number
}
export interface CustomerTicketMessage {
  id: string
  author: 'customer' | 'team'
  authorName: string
  body: string
  createdAt: string
  images: readonly CustomerTicketImage[]
}
export interface CustomerTicket {
  reference: string
  subject: string
  description: string
  status: CustomerTicketStatus
  impact: string
  system: string
  createdAt: string
  lastPublicActivityAt: string
  contact: { name: string; company: string; email: string; site: string }
  images: readonly CustomerTicketImage[]
  messages: readonly CustomerTicketMessage[]
}
export interface CustomerTicketReplyDraft {
  body: string
  images: readonly { file: File; width: number; height: number }[]
}
export const customerTicketStatuses = [
  { value: 'new', label: 'customerTicket.statusNew', description: 'customerTicket.newDescription' },
  {
    value: 'in_progress',
    label: 'customerTicket.statusProgress',
    description: 'customerTicket.progressDescription',
  },
  {
    value: 'waiting_customer',
    label: 'customerTicket.statusWaiting',
    description: 'customerTicket.waitingDescription',
  },
  {
    value: 'closed',
    label: 'customerTicket.statusClosed',
    description: 'customerTicket.closedDescription',
  },
] as const
export const customerReplyLimit = 5000
