import type { CustomerTicketMessage, CustomerTicketReplyDraft } from '@/data/customerTicket'

/** Admin Ticket UI definitions. Records are supplied by the workspace, never fabricated. */
export const adminTicketStatuses = [
  { value: 'new', label: 'adminTickets.statusNew' },
  { value: 'in_progress', label: 'adminTickets.statusInProgress' },
  { value: 'waiting_customer', label: 'adminTickets.statusWaiting' },
  { value: 'closed', label: 'adminTickets.statusClosed' },
] as const

export const adminTicketColumns = [
  'adminTickets.ticketNumber',
  'adminTickets.createdAt',
  'serviceTicket.contactName',
  'serviceTicket.subject',
  'serviceTicket.system',
  'adminTickets.status',
  'serviceTicket.impact',
  'adminTickets.actions',
] as const

export const adminTicketDetailSections = [
  { id: 'ticket-admin-issue', label: 'serviceTicket.issueHeading' },
  { id: 'ticket-admin-images', label: 'adminTickets.images' },
  { id: 'ticket-admin-manage', label: 'adminTickets.manage' },
  { id: 'ticket-admin-history', label: 'adminTickets.history' },
] as const

export interface AdminTicketFilters {
  search: string
  status: string
  system: string
  impact: string
}

export type AdminTicketStatus = (typeof adminTicketStatuses)[number]['value']
export interface AdminTicketPerson {
  id: string
  name: string
}
export interface AdminTicketImage {
  id: string
  name: string
  url: string
  width: number
  height: number
}
export interface AdminTicketEntry {
  id: string
  author: string
  body: string
  createdAt: string
  type?: string
  details?: {
    status?: { before: string; after: string }
    impact?: { before: string; after: string }
    reason?: string
  }
}
export const adminTicketEventLabels = {
  created: 'adminTickets.activityCreated',
  updated: 'adminTickets.activityUpdated',
  customer_replied: 'adminTickets.activityReplied',
  access_link_created: 'adminTickets.activityLinkCreated',
  access_revoked: 'adminTickets.activityAccessRevoked',
  access_link_requested: 'adminTickets.activityLinkRequested',
  access_verified: 'adminTickets.activityVerified',
} as const
export interface AdminTicket {
  id: string
  number: string
  createdAt: string
  status: AdminTicketStatus
  system: string
  impact: string
  subject: string
  details: string
  contact: { name: string; company: string; email: string; phone: string; site: string }
  assignee: AdminTicketPerson | null
  images: AdminTicketImage[]
  notes: AdminTicketEntry[]
  activity: AdminTicketEntry[]
  lockVersion?: number
  messages?: readonly CustomerTicketMessage[]
  emailState?: string
  notificationState?: string
  teamMail?: AdminTicketTeamMail | null
}
export interface AdminTicketTeamMail {
  state: 'pending' | 'processing' | 'accepted' | 'failed'
  canRetry: boolean
}
export interface AdminTicketUpdate {
  status: AdminTicketStatus
  assigneeId: string | null
  note: string
  impact?: string
  publicReply?: string
  reason?: string
  images?: CustomerTicketReplyDraft['images']
  lockVersion?: number
  requestKey?: string
}
