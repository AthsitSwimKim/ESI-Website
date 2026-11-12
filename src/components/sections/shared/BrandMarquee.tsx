import type { CSSProperties } from 'react'

import { Reveal } from '@/components/ui/Reveal'
import type { brandPartners } from '@/data/profileAssets'

/** Two identical copies per row make the rightward loop seamless. */
export function BrandMarquee({ brands }: { brands: typeof brandPartners }) {
  const midpoint = Math.ceil(brands.length / 2)
  const rows = [brands.slice(0, midpoint), brands.slice(midpoint)].filter((row) => row.length)

  return (
    <div className="esi-brand-marquee space-y-8 sm:space-y-10">
      {rows.map((row, index) => (
        <Reveal key={index}>
          <div
            className="esi-brand-track flex w-max"
            style={
              {
                '--brand-count': row.length,
              } as CSSProperties
            }
          >
            {[false, true].map((duplicate) => (
              <ul
                key={String(duplicate)}
                aria-hidden={duplicate || undefined}
                className="esi-brand-group flex shrink-0 items-center"
              >
                {row.map((brand) => (
                  <li
                    key={brand.id}
                    className="esi-brand-logo flex h-20 shrink-0 items-center justify-center"
                  >
                    <img
                      src={brand.image}
                      alt={duplicate ? '' : brand.name}
                      width={brand.width}
                      height={brand.height}
                      className="max-h-16 max-w-full object-contain"
                    />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </Reveal>
      ))}
    </div>
  )
}
