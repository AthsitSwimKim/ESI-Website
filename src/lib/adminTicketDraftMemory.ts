import type { AdminTicketStatus, AdminTicketUpdate } from '@/data/adminServiceTickets'
import type { CustomerTicketReplyDraft } from '@/data/customerTicket'

export interface AdminManagementDraft {
  baseline: { status: AdminTicketStatus; assignee: string; impact: string; lockVersion?: number }
  status: AdminTicketStatus
  assignee: string
  impact: string
  note: string
  reason: string
  pending?: AdminTicketUpdate
}
export interface AdminReplyDraft extends CustomerTicketReplyDraft {
  pending?: AdminTicketUpdate
}
export interface AdminTicketDraftMemory {
  management?: AdminManagementDraft
  reply?: AdminReplyDraft
}

// Recovery across same-tab reauthentication only. Never serialize PII, files, URLs or credentials.
const entries = new Map<
  string,
  { userId: number; touched: number; draft: AdminTicketDraftMemory }
>()
let currentAccount: number | undefined
const ttl = 30 * 60 * 1000
const limit = 3
const valid = (userId: number, ticketId: string) =>
  Number.isSafeInteger(userId) && userId > 0 && /^[1-9]\d{0,19}$/.test(ticketId)
function expire() {
  const oldest = Date.now() - ttl
  for (const [key, entry] of entries) if (entry.touched <= oldest) entries.delete(key)
}
function clone(draft: AdminTicketDraftMemory): AdminTicketDraftMemory {
  return {
    management: draft.management && {
      ...draft.management,
      baseline: { ...draft.management.baseline },
      pending: draft.management.pending && { ...draft.management.pending },
    },
    reply: draft.reply && {
      ...draft.reply,
      images: draft.reply.images.map(({ file, width, height }) => ({ file, width, height })),
      pending: draft.reply.pending && {
        ...draft.reply.pending,
        images: draft.reply.pending.images?.map(({ file, width, height }) => ({
          file,
          width,
          height,
        })),
      },
    },
  }
}
export function readAdminTicketDraft(
  userId: number,
  ticketId: string,
): AdminTicketDraftMemory | undefined {
  expire()
  if (!valid(userId, ticketId) || (currentAccount !== undefined && currentAccount !== userId))
    return
  const entry = entries.get(`${userId}:${ticketId}`)
  return entry && clone(entry.draft)
}
export function writeAdminTicketDraft(
  userId: number,
  ticketId: string,
  patch: { management?: AdminManagementDraft | null; reply?: AdminReplyDraft | null },
) {
  expire()
  if (!valid(userId, ticketId) || (currentAccount !== undefined && currentAccount !== userId))
    return
  const key = `${userId}:${ticketId}`
  const draft = entries.get(key)?.draft || {}
  const next = { ...draft }
  if ('management' in patch) next.management = patch.management || undefined
  if ('reply' in patch) next.reply = patch.reply || undefined
  if (!next.management && !next.reply) {
    entries.delete(key)
    return
  }
  if (
    (next.reply?.images.length || 0) > 5 ||
    (next.reply?.images.reduce((size, image) => size + image.file.size, 0) || 0) > 25 * 1024 * 1024
  )
    return
  entries.delete(key)
  entries.set(key, { userId, touched: Date.now(), draft: clone(next) })
  while (entries.size > limit) entries.delete(entries.keys().next().value!)
}
export function clearAdminTicketDraft(userId: number, ticketId: string) {
  entries.delete(`${userId}:${ticketId}`)
}
export function clearAdminTicketDrafts(userId?: number) {
  if (userId === undefined) currentAccount = undefined
  for (const [key, entry] of entries)
    if (userId === undefined || entry.userId === userId) entries.delete(key)
}
export function retainAdminTicketDrafts(userId: number) {
  currentAccount = userId
  for (const [key, entry] of entries) if (entry.userId !== userId) entries.delete(key)
}
/** Ignore late asynchronous callbacks from the account that explicitly signed out. */
export function endAdminTicketDraftSession() {
  entries.clear()
  currentAccount = 0
}
