/** DRAFT form fields for owner review; D64 is a UI preview, with no ticket submission. */
export const ticketContactFields = [
  {
    name: 'name',
    label: 'serviceTicket.contactName',
    type: 'text',
    autoComplete: 'name',
    required: true,
    maxLength: 120,
  },
  {
    name: 'company',
    label: 'serviceTicket.company',
    type: 'text',
    autoComplete: 'organization',
    required: true,
    maxLength: 180,
  },
  {
    name: 'email',
    label: 'serviceTicket.email',
    type: 'email',
    autoComplete: 'email',
    required: true,
    maxLength: 254,
  },
  {
    name: 'phone',
    label: 'serviceTicket.phone',
    type: 'tel',
    autoComplete: 'tel',
    required: true,
    maxLength: 40,
  },
  {
    name: 'site',
    label: 'serviceTicket.site',
    type: 'text',
    autoComplete: 'off',
    required: false,
    maxLength: 180,
  },
] as const

export const ticketImpactOptions = [
  { value: 'unavailable', label: 'serviceTicket.impactUnavailable', tone: 'high' },
  { value: 'partial', label: 'serviceTicket.impactPartial', tone: 'medium' },
  { value: 'question', label: 'serviceTicket.impactQuestion', tone: 'low' },
] as const

export const emptyTicketDraft = {
  name: '',
  company: '',
  email: '',
  phone: '',
  site: '',
  system: '',
  impact: '',
  subject: '',
  details: '',
}

export type TicketDraft = typeof emptyTicketDraft

/** Initial preview limits; kept separate from the Admin project's image upload policy. */
export const ticketImageLimits = {
  count: 5,
  bytes: 5 * 1024 * 1024,
  mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  accept: '.jpg,.jpeg,.png,.webp',
}
