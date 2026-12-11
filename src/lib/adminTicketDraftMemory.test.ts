import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clearAdminTicketDraft,
  clearAdminTicketDrafts,
  readAdminTicketDraft,
  retainAdminTicketDrafts,
  writeAdminTicketDraft,
  endAdminTicketDraftSession,
} from './adminTicketDraftMemory'

afterEach(() => {
  clearAdminTicketDrafts()
  vi.useRealTimers()
})
const management = () => ({
  baseline: { status: 'in_progress' as const, assignee: '', impact: 'partial', lockVersion: 2 },
  status: 'in_progress' as const,
  assignee: '',
  impact: 'partial',
  note: 'Private draft',
  reason: '',
})

describe('same-tab Admin Ticket draft recovery', () => {
  it('ignores late writes from an explicitly signed-out account until verified login', () => {
    retainAdminTicketDrafts(1)
    writeAdminTicketDraft(1, '1', { management: management() })
    endAdminTicketDraftSession()
    writeAdminTicketDraft(1, '1', { management: management() })
    expect(readAdminTicketDraft(1, '1')).toBeUndefined()
    retainAdminTicketDrafts(2)
    writeAdminTicketDraft(1, '1', { management: management() })
    expect(readAdminTicketDraft(1, '1')).toBeUndefined()
    writeAdminTicketDraft(2, '1', { management: management() })
    expect(readAdminTicketDraft(2, '1')).toBeDefined()
  })
  it('binds drafts to both authenticated account and Ticket and never stores preview URLs', () => {
    const file = new File(['image'], 'camera.png', { type: 'image/png' })
    writeAdminTicketDraft(1, '10', {
      management: management(),
      reply: {
        body: 'Customer reply',
        images: [{ file, width: 2, height: 3 }],
        pending: {
          status: 'in_progress',
          assigneeId: null,
          note: '',
          publicReply: 'Customer reply',
          images: [{ file, width: 2, height: 3 }],
          lockVersion: 2,
          requestKey: 'original-command',
        },
      },
    })
    expect(readAdminTicketDraft(2, '10')).toBeUndefined()
    expect(readAdminTicketDraft(1, '11')).toBeUndefined()
    const restored = readAdminTicketDraft(1, '10')!
    expect(restored.reply?.images[0].file).toBe(file)
    expect(restored.reply?.pending?.requestKey).toBe('original-command')
    expect(restored.reply?.pending?.lockVersion).toBe(2)
    expect(Object.keys(restored.reply!.images[0])).toEqual(['file', 'width', 'height'])
    restored.management!.baseline.lockVersion = 99
    expect(readAdminTicketDraft(1, '10')?.management?.baseline.lockVersion).toBe(2)
  })
  it('expires recovery without extending its lifetime merely by reading', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-17T00:00:00Z'))
    writeAdminTicketDraft(1, '1', { management: management() })
    vi.advanceTimersByTime(29 * 60 * 1000)
    expect(readAdminTicketDraft(1, '1')).toBeDefined()
    vi.advanceTimersByTime(60 * 1000)
    expect(readAdminTicketDraft(1, '1')).toBeUndefined()
  })
  it('bounds memory to the three recently edited tickets, not an unbounded file cache', () => {
    for (const id of ['1', '2', '3']) writeAdminTicketDraft(1, id, { management: management() })
    writeAdminTicketDraft(1, '1', { management: management() })
    writeAdminTicketDraft(1, '4', { management: management() })
    expect(readAdminTicketDraft(1, '2')).toBeUndefined()
    expect(['1', '3', '4'].every((id) => !!readAdminTicketDraft(1, id))).toBe(true)
  })
  it('clears accepted discards and account changes without restoring another account data', () => {
    writeAdminTicketDraft(1, '1', { management: management() })
    writeAdminTicketDraft(2, '1', { management: management() })
    retainAdminTicketDrafts(2)
    expect(readAdminTicketDraft(1, '1')).toBeUndefined()
    expect(readAdminTicketDraft(2, '1')).toBeDefined()
    clearAdminTicketDraft(2, '1')
    expect(readAdminTicketDraft(2, '1')).toBeUndefined()
    writeAdminTicketDraft(2, '2', { management: management() })
    clearAdminTicketDrafts()
    expect(readAdminTicketDraft(2, '2')).toBeUndefined()
  })
  it('clears only a successfully sent form while preserving the other form draft', () => {
    writeAdminTicketDraft(1, '1', {
      management: management(),
      reply: { body: 'Reply', images: [] },
    })
    writeAdminTicketDraft(1, '1', { reply: null })
    expect(readAdminTicketDraft(1, '1')?.reply).toBeUndefined()
    expect(readAdminTicketDraft(1, '1')?.management?.note).toBe('Private draft')
    writeAdminTicketDraft(1, '1', { management: null })
    expect(readAdminTicketDraft(1, '1')).toBeUndefined()
  })
})
