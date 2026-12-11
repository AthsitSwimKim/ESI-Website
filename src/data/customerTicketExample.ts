/** D72: labelled Dev-only public conversation. No Admin record or private notes are imported. */
import type { CustomerTicket } from '@/data/customerTicket'
import { solutionImages } from '@/data/profileAssets'
import { localize } from '@/lib/utils'
import type { Lang } from '@/types'

const copy = {
  subject: {
    en: 'Example: some cameras are not displaying video',
    th: 'ตัวอย่าง: ภาพจากกล้องบางจุดไม่แสดง',
  },
  description: {
    en: 'Example report: some cameras do not display video on the monitoring screen. Other cameras are still working. The example system diagram is attached.',
    th: 'ตัวอย่างข้อมูล: ภาพจากกล้องบางจุดไม่แสดงบนจอเฝ้าระวัง ขณะที่กล้องจุดอื่นยังใช้งานได้ แนบแผนผังระบบตัวอย่างเพื่อประกอบการตรวจสอบ',
  },
  name: { en: 'Example contact', th: 'ผู้ติดต่อตัวอย่าง' },
  company: { en: 'Example company', th: 'บริษัทตัวอย่าง' },
  site: { en: 'Example installation area', th: 'พื้นที่ติดตั้งตัวอย่าง' },
  team: { en: 'Example support team', th: 'ทีมงานตัวอย่าง' },
  reply: {
    en: 'Example team reply: please tell us which camera locations are affected and attach an image of the monitoring screen, if available.',
    th: 'ตัวอย่างคำตอบจากทีมงาน: ขอทราบตำแหน่งกล้องที่พบปัญหา และแนบภาพหน้าจอเฝ้าระวังเพิ่มเติมหากสะดวกครับ',
  },
  image: { en: 'Example image — CCTV system diagram', th: 'ภาพตัวอย่าง — แผนผังระบบ CCTV' },
}
export function createCustomerTicketExample(lang: Lang): CustomerTicket {
  const l = (value: { en: string; th: string }) => localize(value, lang)
  const image = solutionImages['cctv-security'][0]!
  return {
    reference: 'EXAMPLE-001',
    subject: l(copy.subject),
    description: l(copy.description),
    status: 'waiting_customer',
    impact: 'partial',
    system: 'cctv-security',
    createdAt: '2026-11-16T02:00:00Z',
    lastPublicActivityAt: '2026-11-16T02:15:00Z',
    contact: {
      name: l(copy.name),
      company: l(copy.company),
      site: l(copy.site),
      email: 'customer@example.test',
    },
    images: [
      {
        id: 'example-public-diagram',
        name: l(copy.image),
        url: image.src,
        width: image.width,
        height: image.height,
      },
    ],
    messages: [
      {
        id: 'example-public-report',
        author: 'customer',
        authorName: l(copy.name),
        body: l(copy.description),
        createdAt: '2026-11-16T02:00:00Z',
        images: [],
      },
      {
        id: 'example-public-reply',
        author: 'team',
        authorName: l(copy.team),
        body: l(copy.reply),
        createdAt: '2026-11-16T02:15:00Z',
        images: [],
      },
    ],
  }
}
