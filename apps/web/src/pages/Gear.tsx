import type { CategoryTree, ProductList, ProductSort } from '@anytimegear/core'
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useCategories, useProducts } from '../api/queries.ts'
import { bagActions } from '../bag/bag.ts'
import { readSearch, carrySearch, SORTS, withParams, type SearchState } from '../search/params.ts'
import { SearchBar, type SearchValues } from '../search/SearchBar.tsx'
import { Button } from '../ui/Button.tsx'
import { cx } from '../ui/cx.ts'
import { Dialog } from '../ui/Dialog.tsx'
import { Select } from '../ui/Field.tsx'
import { formatMoney, formatPeriod, lineVar } from '../ui/format.ts'
import { CloseIcon } from '../ui/icons.tsx'
import { ProductCard } from '../ui/ProductCard.tsx'
import { EmptyState, ErrorState, Skeleton } from '../ui/States.tsx'
import { useDocumentTitle } from '../ui/useDocumentTitle.ts'
import s from './Gear.module.css'

type Change = (changes: Record<string, string | string[] | null>) => void
const FILTER_KEYS = ['category', 'subcategory', 'brand', 'minRate', 'maxRate', 'q'] as const

function PriceForm({ state, facets, change }: { state: SearchState; facets?: ProductList['facets']; change: Change }) {
  const dollars = (cents: number | undefined) => (cents === undefined ? '' : String(cents / 100))
  const [min, setMin] = useState(dollars(state.query.minRate))
  const [max, setMax] = useState(dollars(state.query.maxRate))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    change({ minRate: min || null, maxRate: max || null })
  }
  return (
    <form className={s.price} onSubmit={submit}>
      <label>
        <span>Min $</span>
        <input type="number" inputMode="numeric" min="0" step="any" value={min} placeholder={facets ? String(Math.floor(facets.minRate / 100)) : ''} onChange={(e) => setMin(e.target.value)} />
      </label>
      <label>
        <span>Max $</span>
        <input type="number" inputMode="numeric" min="0" step="any" value={max} placeholder={facets ? String(Math.ceil(facets.maxRate / 100)) : ''} onChange={(e) => setMax(e.target.value)} />
      </label>
      <Button type="submit" variant="secondary" size="sm">Apply</Button>
    </form>
  )
}

function Filters({ state, categories, facets, change }: { state: SearchState; categories: CategoryTree[]; facets?: ProductList['facets']; change: Change }) {
  const { category, subcategory, brands = [] } = state.query
  const active = categories.find((c) => c.slug === category)
  // Brands stay listed while selected, even if the other filters leave them with nothing.
  const names = [...(facets?.brands ?? [])]
  for (const name of brands) if (!names.some((b) => b.name === name)) names.push({ name, count: 0 })

  return (
    <div className={s.filters}>
      <fieldset>
        <legend>Category</legend>
        <ul role="list">
          <li>
            <button type="button" aria-pressed={!category} onClick={() => change({ category: null, subcategory: null, brand: null })}>All gear</button>
          </li>
          {categories.map((c) => (
            <li key={c.id} style={{ '--line': lineVar(c.line) } as React.CSSProperties}>
              <button type="button" aria-pressed={c.slug === category && !subcategory} onClick={() => change({ category: c.slug, subcategory: null, brand: null })}>
                <span className={s.swatch} aria-hidden="true" />{c.name}
              </button>
              {active?.id === c.id && (
                <ul role="list" className={s.subs}>
                  {c.subcategories.map((sub) => (
                    <li key={sub.id}>
                      <button type="button" aria-pressed={sub.slug === subcategory} onClick={() => change({ subcategory: sub.slug === subcategory ? null : sub.slug, brand: null })}>{sub.name}</button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </fieldset>
      {names.length > 0 && (
        <fieldset>
          <legend>Brand</legend>
          {names.map((b) => (
            <label key={b.name} className={s.check}>
              <input type="checkbox" checked={brands.includes(b.name)}
                onChange={(e) => change({ brand: e.target.checked ? [...brands, b.name] : brands.filter((x) => x !== b.name) })} />
              <span>{b.name}</span>
              <span className={s.num}>{b.count}</span>
            </label>
          ))}
        </fieldset>
      )}
      <fieldset>
        <legend>Price per day</legend>
        <PriceForm key={`${state.query.minRate}-${state.query.maxRate}`} state={state} facets={facets} change={change} />
      </fieldset>
    </div>
  )
}

type Changes = Parameters<Change>[0]
interface Chip { label: string; changes: Changes }

function chips(state: SearchState, categories: CategoryTree[]): Chip[] {
  const { q, category, subcategory, brands = [], minRate, maxRate } = state.query
  const cat = categories.find((c) => c.slug === category)
  const sub = categories.flatMap((c) => c.subcategories).find((x) => x.slug === subcategory)
  const list: Chip[] = []
  if (q) list.push({ label: `"${q}"`, changes: { q: null } })
  if (category) list.push({ label: cat?.name ?? category, changes: { category: null, subcategory: null } })
  if (subcategory) list.push({ label: sub?.name ?? subcategory, changes: { subcategory: null } })
  for (const b of brands) list.push({ label: b, changes: { brand: brands.filter((x) => x !== b) } })
  if (minRate !== undefined) list.push({ label: `From ${formatMoney(minRate)}`, changes: { minRate: null } })
  if (maxRate !== undefined) list.push({ label: `Up to ${formatMoney(maxRate)}`, changes: { maxRate: null } })
  return list
}

export default function Gear() {
  const [params, setParams] = useSearchParams()
  const state = readSearch(params)
  const [dialog, setDialog] = useState(false)
  const categories = useCategories().data ?? []
  const products = useProducts(state.query)
  const data = products.data

  const change: Change = (changes) => setParams((prev) => withParams(prev, changes), { replace: false, preventScrollReset: true })
  const category = categories.find((c) => c.slug === state.query.category)
  const sub = category?.subcategories.find((x) => x.slug === state.query.subcategory)
  const title = sub?.name ?? category?.name ?? 'All gear'
  useDocumentTitle(title)

  const search = ({ period, quantity, q }: SearchValues) => {
    if (period) bagActions.setPeriod(period)
    change({ start: period?.start ?? null, end: period?.end ?? null, quantity: quantity > 1 ? String(quantity) : null, q: q.trim() || null })
  }
  const clearAll = () => change(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])))
  const active = chips(state, categories)
  const filters = <Filters state={state} categories={categories} facets={data?.facets} change={change} />
  const count = data ? `${data.total} ${data.total === 1 ? 'item' : 'items'}` : 'Loading gear'

  return (
    <div className="wrap page">
      <header className={s.head} style={{ '--line': category ? lineVar(category.line) : 'var(--floor)' } as React.CSSProperties}>
        <h1>{title}</h1>
        <p>{state.period ? `Availability for ${formatPeriod(state.period)}.` : 'Add dates to see what is free and what it costs.'}</p>
      </header>
      <div className={s.search}>
        <SearchBar initial={{ period: state.period, quantity: state.quantity, q: state.query.q ?? '' }} onSearch={search} />
      </div>

      <div className={s.layout}>
        <aside className={s.sidebar} aria-label="Filters">{filters}</aside>
        <section aria-label="Results" aria-busy={products.isFetching}>
          <div className={s.toolbar}>
            <p role="status" className={s.count}>{count}</p>
            <Button variant="secondary" size="sm" className={s.filterButton} onClick={() => setDialog(true)}>
              Filters{active.length > 0 && ` (${active.length})`}
            </Button>
            <Select label="Sort by" fieldClassName={s.sort} value={state.query.sort ?? 'popular'}
              onChange={(e) => change({ sort: (e.target.value as ProductSort) === 'popular' ? null : e.target.value })}>
              {SORTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </div>
          {active.length > 0 && (
            <ul role="list" className={s.chips}>
              {active.map((c) => (
                <li key={c.label}>
                  <button type="button" onClick={() => change(c.changes)} aria-label={`Remove filter ${c.label}`}>{c.label}<CloseIcon width={14} height={14} /></button>
                </li>
              ))}
              <li><button type="button" className={s.clear} onClick={clearAll}>Clear all</button></li>
            </ul>
          )}

          {products.error ? (
            <ErrorState error={products.error} onRetry={() => void products.refetch()} />
          ) : !data ? (
            <div className={s.grid}>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} height={320} />)}</div>
          ) : data.items.length === 0 ? (
            <EmptyState title="No gear matches that" action={active.length > 0
              ? <Button onClick={clearAll}>Clear all filters</Button>
              : <Link to="/gear">Show all gear</Link>}>
              Try fewer filters, a smaller quantity or different dates.
            </EmptyState>
          ) : (
            <div className={cx(s.grid, products.isPlaceholderData && s.stale)}>
              {data.items.map((p) => (
                <ProductCard key={p.id} product={p} period={state.period ?? undefined} search={carrySearch(state.period, state.quantity)} headingLevel={2} />
              ))}
            </div>
          )}
        </section>
      </div>

      <Dialog open={dialog} onClose={() => setDialog(false)} title="Filters" variant="sheet"
        footer={<>
          <Button variant="secondary" onClick={clearAll}>Clear all</Button>
          <Button onClick={() => setDialog(false)}>Show {count}</Button>
        </>}>
        {filters}
      </Dialog>
    </div>
  )
}
