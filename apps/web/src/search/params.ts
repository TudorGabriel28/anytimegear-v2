import type { Period, ProductQuery, ProductSort } from '@anytimegear/core'
import { validPeriod } from '../bag/bag.ts'

export const SORTS: { value: ProductSort; label: string }[] = [
  { value: 'popular', label: 'Most popular' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
]

const positive = (value: string | null): number | undefined => {
  const n = value ? Number(value) : NaN
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

export interface SearchState {
  query: ProductQuery
  period: Period | null
  quantity: number
}

/** The URL is the only state of the gear list. Prices are whole dollars there, cents in the query. */
export function readSearch(params: URLSearchParams): SearchState {
  const period = validPeriod(params.get('start'), params.get('end'))
  const quantity = Math.min(99, Math.max(1, Math.floor(positive(params.get('quantity')) ?? 1)))
  const sort = SORTS.find((s) => s.value === params.get('sort'))?.value
  const min = positive(params.get('minRate'))
  const max = positive(params.get('maxRate'))
  const brands = params.getAll('brand')
  const query: ProductQuery = {
    q: params.get('q')?.trim() || undefined,
    category: params.get('category') ?? undefined,
    subcategory: params.get('subcategory') ?? undefined,
    brands: brands.length ? brands : undefined,
    minRate: min === undefined ? undefined : Math.round(min * 100),
    maxRate: max === undefined ? undefined : Math.round(max * 100),
    ...(period ?? {}),
    quantity: quantity > 1 ? quantity : undefined,
    sort,
  }
  return { query, period, quantity }
}

/** Returns a copy with the given keys replaced; empty values remove the key. */
export function withParams(params: URLSearchParams, changes: Record<string, string | string[] | null | undefined>): URLSearchParams {
  const next = new URLSearchParams(params)
  for (const [key, value] of Object.entries(changes)) {
    next.delete(key)
    for (const v of Array.isArray(value) ? value : [value]) if (v) next.append(key, v)
  }
  return next
}

/** The part of a search that follows the visitor onto a product page. */
export function carrySearch(period: Period | null, quantity: number): string {
  const params = withParams(new URLSearchParams(), {
    start: period?.start,
    end: period?.end,
    quantity: quantity > 1 ? String(quantity) : null,
  }).toString()
  return params ? `?${params}` : ''
}
