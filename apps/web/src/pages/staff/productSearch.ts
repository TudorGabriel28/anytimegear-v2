import { fold, type ProductView } from '@anytimegear/core'

/** Staff search: every word, in either language, with or without diacritics. */
export function matchesProduct(p: Pick<ProductView, 'name' | 'brand' | 'subcategory'>, text: string): boolean {
  const haystack = fold(`${p.name.en} ${p.name.ro} ${p.brand} ${p.subcategory.name.en} ${p.subcategory.name.ro}`)
  return fold(text).split(/\s+/).every((term) => haystack.includes(term))
}
