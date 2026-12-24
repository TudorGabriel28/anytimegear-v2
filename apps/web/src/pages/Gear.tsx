import type { CategoryTree, ProductList, ProductSort } from '@anytimegear/core'
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useCategories, useProducts } from '../api/queries.ts'
import { bagActions } from '../bag/bag.ts'
import { useI18n } from '../i18n/index.tsx'
import { readSearch, carrySearch, SORTS, withParams, type SearchState } from '../search/params.ts'
import { SearchBar, type SearchValues } from '../search/SearchBar.tsx'
import { Button } from '../ui/Button.tsx'
import { cx } from '../ui/cx.ts'
import { Dialog } from '../ui/Dialog.tsx'
import { Select } from '../ui/Field.tsx'
import { lineVar } from '../ui/format.ts'
import { CloseIcon } from '../ui/icons.tsx'
import { ProductCard } from '../ui/ProductCard.tsx'
import { EmptyState, ErrorState, Skeleton } from '../ui/States.tsx'
import { useDocumentTitle } from '../ui/useDocumentTitle.ts'
import s from './Gear.module.css'

type Change = (changes: Record<string, string | string[] | null>) => void
const FILTER_KEYS = ['category', 'subcategory', 'brand', 'minRate', 'maxRate', 'q'] as const

function PriceForm({ state, facets, change }: { state: SearchState; facets?: ProductList['facets']; change: Change }) {
  const { t } = useI18n()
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
        <span>{t.shop.gear.minPrice}</span>
        <input type="number" inputMode="numeric" min="0" step="any" value={min} placeholder={facets ? String(Math.floor(facets.minRate / 100)) : ''} onChange={(e) => setMin(e.target.value)} />
      </label>
      <label>
        <span>{t.shop.gear.maxPrice}</span>
        <input type="number" inputMode="numeric" min="0" step="any" value={max} placeholder={facets ? String(Math.ceil(facets.maxRate / 100)) : ''} onChange={(e) => setMax(e.target.value)} />
      </label>
      <Button type="submit" variant="secondary" size="sm">{t.common.apply}</Button>
    </form>
  )
}

function Filters({ state, categories, facets, change }: { state: SearchState; categories: CategoryTree[]; facets?: ProductList['facets']; change: Change }) {
  const { t, l } = useI18n()
  const { category, subcategory, brands = [] } = state.query
  const active = categories.find((c) => c.slug === category)
  // Brands stay listed while selected, even if the other filters leave them with nothing.
  const names = [...(facets?.brands ?? [])]
  for (const name of brands) if (!names.some((b) => b.name === name)) names.push({ name, count: 0 })

  return (
    <div className={s.filters}>
      <fieldset>
        <legend>{t.shop.gear.category}</legend>
        <ul role="list">
          <li>
            <button type="button" aria-pressed={!category} onClick={() => change({ category: null, subcategory: null, brand: null })}>{t.common.allGear}</button>
          </li>
          {categories.map((c) => (
            <li key={c.id} style={{ '--line': lineVar(c.line) } as React.CSSProperties}>
              <button type="button" aria-pressed={c.slug === category && !subcategory} onClick={() => change({ category: c.slug, subcategory: null, brand: null })}>
                <span className={s.swatch} aria-hidden="true" />{l(c.name)}
              </button>
              {active?.id === c.id && (
                <ul role="list" className={s.subs}>
                  {c.subcategories.map((sub) => (
                    <li key={sub.id}>
                      <button type="button" aria-pressed={sub.slug === subcategory} onClick={() => change({ subcategory: sub.slug === subcategory ? null : sub.slug, brand: null })}>{l(sub.name)}</button>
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
          <legend>{t.shop.gear.brand}</legend>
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
        <legend>{t.shop.gear.pricePerDay}</legend>
        <PriceForm key={`${state.query.minRate}-${state.query.maxRate}`} state={state} facets={facets} change={change} />
      </fieldset>
    </div>
  )
}

type Changes = Parameters<Change>[0]
interface Chip { id: string; label: string; changes: Changes }

function useChips(state: SearchState, categories: CategoryTree[]): Chip[] {
  const { t, f, l } = useI18n()
  const { q, category, subcategory, brands = [], minRate, maxRate } = state.query
  const cat = categories.find((c) => c.slug === category)
  const sub = categories.flatMap((c) => c.subcategories).find((x) => x.slug === subcategory)
  const list: Chip[] = []
  if (q) list.push({ id: 'q', label: t.shop.gear.quoted(q), changes: { q: null } })
  if (category) list.push({ id: 'category', label: cat ? l(cat.name) : category, changes: { category: null, subcategory: null } })
  if (subcategory) list.push({ id: 'subcategory', label: sub ? l(sub.name) : subcategory, changes: { subcategory: null } })
  for (const b of brands) list.push({ id: `brand:${b}`, label: b, changes: { brand: brands.filter((x) => x !== b) } })
  if (minRate !== undefined) list.push({ id: 'min', label: t.shop.gear.fromPrice(f.money(minRate)), changes: { minRate: null } })
  if (maxRate !== undefined) list.push({ id: 'max', label: t.shop.gear.upToPrice(f.money(maxRate)), changes: { maxRate: null } })
  return list
}

export default function Gear() {
  const { t, f, l } = useI18n()
  const [params, setParams] = useSearchParams()
  const state = readSearch(params)
  const [dialog, setDialog] = useState(false)
  const categories = useCategories().data ?? []
  const products = useProducts(state.query)
  const data = products.data

  const change: Change = (changes) => setParams((prev) => withParams(prev, changes), { replace: false, preventScrollReset: true })
  const category = categories.find((c) => c.slug === state.query.category)
  const sub = category?.subcategories.find((x) => x.slug === state.query.subcategory)
  const named = sub ?? category
  const title = named ? l(named.name) : t.common.allGear
  useDocumentTitle(title)

  const search = ({ period, quantity, q }: SearchValues) => {
    if (period) bagActions.setPeriod(period)
    change({ start: period?.start ?? null, end: period?.end ?? null, quantity: quantity > 1 ? String(quantity) : null, q: q.trim() || null })
  }
  const clearAll = () => change(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])))
  const active = useChips(state, categories)
  const filters = <Filters state={state} categories={categories} facets={data?.facets} change={change} />
  const count = data ? t.common.itemCount(data.total) : t.shop.gear.loading

  return (
    <div className="wrap page">
      <header className={s.head} style={{ '--line': category ? lineVar(category.line) : 'var(--floor)' } as React.CSSProperties}>
        <h1>{title}</h1>
        <p>{state.period ? t.shop.gear.availabilityFor(f.period(state.period)) : t.shop.gear.addDates}</p>
      </header>
      <div className={s.search}>
        <SearchBar initial={{ period: state.period, quantity: state.quantity, q: state.query.q ?? '' }} onSearch={search} />
      </div>

      <div className={s.layout}>
        <aside className={s.sidebar} aria-label={t.shop.gear.filters}>{filters}</aside>
        <section aria-label={t.shop.gear.results} aria-busy={products.isFetching}>
          <div className={s.toolbar}>
            <p role="status" className={s.count}>{count}</p>
            <Button variant="secondary" size="sm" className={s.filterButton} onClick={() => setDialog(true)}>
              {active.length > 0 ? t.shop.gear.filtersWithCount(active.length) : t.shop.gear.filters}
            </Button>
            <Select label={t.shop.gear.sortBy} fieldClassName={s.sort} value={state.query.sort ?? 'popular'}
              onChange={(e) => change({ sort: (e.target.value as ProductSort) === 'popular' ? null : e.target.value })}>
              {SORTS.map((o) => <option key={o} value={o}>{t.shop.gear.sort[o]}</option>)}
            </Select>
          </div>
          {active.length > 0 && (
            <ul role="list" className={s.chips}>
              {active.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => change(c.changes)} aria-label={t.shop.gear.removeFilter(c.label)}>{c.label}<CloseIcon width={14} height={14} /></button>
                </li>
              ))}
              <li><button type="button" className={s.clear} onClick={clearAll}>{t.common.clearAll}</button></li>
            </ul>
          )}

          {products.error ? (
            <ErrorState error={products.error} onRetry={() => void products.refetch()} />
          ) : !data ? (
            <div className={s.grid}>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} height={320} />)}</div>
          ) : data.items.length === 0 ? (
            <EmptyState title={t.shop.gear.emptyTitle} action={active.length > 0
              ? <Button onClick={clearAll}>{t.shop.gear.clearFilters}</Button>
              : <Link to="/gear">{t.shop.gear.showAll}</Link>}>
              {t.shop.gear.emptyBody}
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

      <Dialog open={dialog} onClose={() => setDialog(false)} title={t.shop.gear.filters} variant="sheet"
        footer={<>
          <Button variant="secondary" onClick={clearAll}>{t.common.clearAll}</Button>
          <Button onClick={() => setDialog(false)}>{data ? t.shop.gear.showResults(count) : t.shop.gear.showLoading}</Button>
        </>}>
        {filters}
      </Dialog>
    </div>
  )
}
