/** D70: clearly labelled, Dev-only example content for reviewing the detail screen.
 * Uses existing owner-supplied CCTV illustrations; never imported by a live data provider.
 */
import type { AdminTicket } from '@/data/adminServiceTickets'
import { solutionImages } from '@/data/profileAssets'
import { localize } from '@/lib/utils'
import type { Lang } from '@/types'

const copy = {
  customer: { en: 'Example contact', th: 'ผู้ติดต่อตัวอย่าง' },
  company: { en: 'Example company', th: 'บริษัทตัวอย่าง' },
  site: { en: 'Example installation area', th: 'พื้นที่ติดตั้งตัวอย่าง' },
  engineer: { en: 'Example ESI engineer', th: 'วิศวกร ESI ตัวอย่าง' },
  subject: {
    en: 'Example: some cameras are not displaying video',
    th: 'ตัวอย่าง: ภาพจากกล้องบางจุดไม่แสดง',
  },
  details: {
    en: 'Example report for screen review: some cameras do not display video on the monitoring screen, while other cameras remain available.\n\nPlease review the attached example system diagram and camera illustration.',
    th: 'ตัวอย่างข้อมูลสำหรับตรวจหน้าจอ: ภาพจากกล้องบางจุดไม่แสดงบนจอเฝ้าระวัง ขณะที่กล้องจุดอื่นยังแสดงภาพได้\n\nแนบแผนผังระบบและภาพประกอบกล้องตัวอย่างสำหรับตรวจดูส่วนรูปภาพ',
  },
  diagram: { en: 'Example image — CCTV system diagram', th: 'ภาพตัวอย่าง — แผนผังระบบ CCTV' },
  camera: { en: 'Example image — PTZ camera', th: 'ภาพตัวอย่าง — กล้อง PTZ' },
  note: {
    en: 'Example internal note: review the reported camera locations and system diagram.',
    th: 'ตัวอย่างบันทึกภายใน: ตรวจสอบตำแหน่งกล้องที่แจ้งและแผนผังระบบ',
  },
  received: { en: 'Example activity: ticket received', th: 'ตัวอย่างประวัติ: รับเรื่องแจ้งปัญหา' },
  assigned: {
    en: 'Example activity: assigned to the example engineer',
    th: 'ตัวอย่างประวัติ: มอบหมายให้วิศวกรตัวอย่าง',
  },
}

export function createAdminTicketExample(lang: Lang) {
  const l = (value: { en: string; th: string }) => localize(value, lang)
  const assignee = { id: 'example-engineer', name: l(copy.engineer) }
  const references = solutionImages['cctv-security']
  const ticket: AdminTicket = {
    id: 'example-detail',
    number: 'EXAMPLE-001',
    createdAt: '2026-11-13T02:00:00Z',
    status: 'in_progress',
    system: 'cctv-security',
    impact: 'partial',
    subject: l(copy.subject),
    details: l(copy.details),
    contact: {
      name: l(copy.customer),
      company: l(copy.company),
      email: 'customer@example.test',
      phone: '',
      site: l(copy.site),
    },
    assignee,
    images: [
      {
        id: 'example-diagram',
        name: l(copy.diagram),
        url: references[0]!.src,
        width: references[0]!.width,
        height: references[0]!.height,
      },
      {
        id: 'example-camera',
        name: l(copy.camera),
        url: references[2]!.src,
        width: references[2]!.width,
        height: references[2]!.height,
      },
    ],
    notes: [
      {
        id: 'example-note',
        author: assignee.name,
        body: l(copy.note),
        createdAt: '2026-11-13T02:15:00Z',
      },
    ],
    activity: [
      {
        id: 'example-received',
        author: l(copy.customer),
        body: l(copy.received),
        createdAt: '2026-11-13T02:00:00Z',
      },
      {
        id: 'example-assigned',
        author: assignee.name,
        body: l(copy.assigned),
        createdAt: '2026-11-13T02:10:00Z',
      },
    ],
  }
  return { ticket, assignees: [assignee] }
}
