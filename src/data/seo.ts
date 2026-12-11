import type { Lang, Localized } from '@/types'

/** SEO defaults (spec §44). Home and the solution pages target searches in Thailand. */
export const seo = {
  siteTitle: {
    en: 'Industrial System Integrator in Thailand | ESI',
    th: 'บริษัทติดตั้งระบบสื่อสารอุตสาหกรรมในไทย | ESI',
  } satisfies Localized,
  siteDescription: {
    en: 'Engineering System Integration Co., Ltd. designs and installs industrial communication, network and security systems for plants in Thailand.',
    th: 'บริษัท เอ็นจิเนียริ่ง ซิสเต็ม อินทีเกรชั่น จำกัด ออกแบบและติดตั้งระบบสื่อสาร เครือข่าย และระบบรักษาความปลอดภัยสำหรับโรงงานในไทย',
  } satisfies Localized,
  solutions: {
    title: {
      en: 'Industrial Communication & Security Systems in Thailand',
      th: 'ระบบสื่อสารและระบบรักษาความปลอดภัยอุตสาหกรรมในไทย',
    },
    description: {
      en: 'Explore ESI’s seven industrial solutions in Thailand: PA/GA, LAN/WAN, PABX, CCTV, access control, radio communication and video walls.',
      th: 'รู้จักบริการระบบอุตสาหกรรมของ ESI ในไทย ทั้ง PA/GA เครือข่าย LAN/WAN ตู้สาขา PABX กล้อง CCTV ระบบควบคุมการเข้าออก วิทยุสื่อสาร และ Video Wall',
    },
  },
  titleSuffix: ' | ESI',
  /** 1200×630 Open Graph image — generated in Phase 8. */
  ogImage: '/og-cover.jpg',
  locale: { en: 'en_US', th: 'th_TH' } satisfies Localized,
}

export function pageTitle(page: string): string {
  return `${page}${seo.titleSuffix}`
}

export function getUrlLanguage(search: string): Lang | undefined {
  const lang = new URLSearchParams(search).get('lang')
  return lang === 'th' || lang === 'en' ? lang : undefined
}

export function isLocalizedSeoPath(path: string): boolean {
  return path === '/' || /^\/solutions(?:\/[^/]+)?\/?$/i.test(path)
}
