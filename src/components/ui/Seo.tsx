import { useLocation } from 'react-router-dom'

import { company } from '@/data/company'
import { getBrandPartners } from '@/data/partners'
import { getUrlLanguage, seo } from '@/data/seo'
import { useT } from '@/i18n'

interface SeoProps {
  title: string
  description?: string
  /** Route path starting with '/', used for the canonical + og:url. */
  path: string
  image?: string
  type?: 'website' | 'article'
  noIndex?: boolean
  /** Indexable Thai alternate and the brands already displayed on this page. */
  localized?: { brandIds?: readonly string[] }
}

/**
 * Per-page metadata. React 19 hoists <title>, <meta> and <link> rendered anywhere in the tree
 * into <head>, so no Helmet is needed (architecture.md §6). Render it first in every page.
 */
export function Seo({
  title,
  description,
  path,
  image = seo.ogImage,
  type = 'website',
  noIndex = false,
  localized,
}: SeoProps) {
  const { search } = useLocation()
  const { l, lang } = useT()
  const baseUrl = company.siteUrl + path
  const thaiUrl = `${baseUrl}?lang=th`
  const url = localized && getUrlLanguage(search) === 'th' ? thaiUrl : baseUrl
  const resolvedDescription = description || l(seo.siteDescription)
  const brands = localized ? getBrandPartners(localized.brandIds) : []
  const structuredData = localized && {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url,
    name: title,
    description: resolvedDescription,
    inLanguage: lang,
    ...(brands.length && { mentions: brands.map(({ name }) => ({ '@type': 'Brand', name })) }),
  }
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={resolvedDescription} />
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      <link rel="canonical" href={url} />
      {localized && (
        <>
          <link rel="alternate" hrefLang="en" href={baseUrl} />
          <link rel="alternate" hrefLang="th" href={thaiUrl} />
          <link rel="alternate" hrefLang="x-default" href={baseUrl} />
        </>
      )}
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={company.shortName} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={resolvedDescription} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={company.siteUrl + image} />
      <meta property="og:locale" content={l(seo.locale)} />
      <meta name="twitter:card" content="summary_large_image" />
      {structuredData && (
        <script type="application/ld+json">
          {JSON.stringify(structuredData).replaceAll('<', '\\u003c')}
        </script>
      )}
    </>
  )
}
