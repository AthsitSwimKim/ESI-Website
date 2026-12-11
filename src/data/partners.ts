import { brandPartners } from './profileAssets'

/** Representative brands from each profile solution with a branding-family list. */
export const featuredBrandIds = [
  'industronic',
  'gai-tronics',
  'cisco',
  'moxa',
  'panasonic',
  'nec',
  'axis',
  'pelco',
  'suprema',
  'genetec',
  'motorola',
  'kenwood',
]

/** Keep familiar Home brands first, then include every remaining profile brand. */
export const homeBrandIds = [
  ...featuredBrandIds,
  ...brandPartners.filter((brand) => !featuredBrandIds.includes(brand.id)).map((brand) => brand.id),
]

export function getBrandPartners(ids?: readonly string[]) {
  return ids ? ids.flatMap((id) => brandPartners.filter((brand) => brand.id === id)) : brandPartners
}
