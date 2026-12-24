import { addDays, daysInclusive, GearError, localToday, type Period, type ProductView } from '@anytimegear/core'
import { useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useAvailability, useProduct, useProducts } from '../api/queries.ts'
import { bagActions, useBag, validPeriod } from '../bag/bag.ts'
import { useI18n } from '../i18n/index.tsx'
import { GearStage } from '../gear3d/index.tsx'
import { withParams } from '../search/params.ts'
import { Button, LinkButton } from '../ui/Button.tsx'
import { addMonths, Calendar, type DayInfo } from '../ui/Calendar.tsx'
import { DateRangePicker } from '../ui/DateRangePicker.tsx'
import { periodDays } from '../ui/format.ts'
import { LineTag } from '../ui/LineTag.tsx'
import { ProductCard } from '../ui/ProductCard.tsx'
import { QuantityStepper } from '../ui/QuantityStepper.tsx'
import { EmptyState, ErrorState, Skeleton } from '../ui/States.tsx'
import { useToast } from '../ui/Toast.tsx'
import { useDocumentTitle } from '../ui/useDocumentTitle.ts'
import s from './Product.module.css'

function AvailabilityCalendar({ product, period, onChange }: { product: ProductView; period: Period | null; onChange: (p: Period) => void }) {
  const { t } = useI18n()
  const today = localToday()
  const [month, setMonth] = useState(() => `${(period?.start ?? today).slice(0, 7)}-01`)
  // Follow a period picked elsewhere to its month.
  const [seenStart, setSeenStart] = useState(period?.start)
  if (period?.start !== seenStart) {
    setSeenStart(period?.start)
    if (period && (period.start < month || period.start >= addMonths(month, 2))) setMonth(`${period.start.slice(0, 7)}-01`)
  }

  const from = month < today ? today : month
  const days = daysInclusive(from, addDays(addMonths(month, 2), -1))
  const availability = useAvailability(product.id, from, days)
  const free = useMemo(() => new Map((availability.data ?? []).map((d) => [d.date, d.available])), [availability.data])
  const dayInfo = (date: string): DayInfo | undefined => {
    const n = free.get(date)
    if (n === undefined) return undefined
    const words = t.shop.product
    return n === 0
      ? { text: words.dayNone, label: words.dayNoneLabel, soldOut: true }
      : { text: words.dayFree(n), label: words.dayFreeLabel(n) }
  }

  return (
    <>
      {availability.error && <ErrorState error={availability.error} onRetry={() => void availability.refetch()} title={t.shop.product.calendarError} />}
      <Calendar value={period} onChange={onChange} month={month} onMonthChange={setMonth} dayInfo={dayInfo} />
    </>
  )
}

function Similar({ product }: { product: ProductView }) {
  const { t } = useI18n()
  const list = useProducts({ category: product.category.slug })
  const sameSub = (p: ProductView) => Number(p.subcategory.id === product.subcategory.id)
  const items = (list.data?.items ?? [])
    .filter((p) => p.id !== product.id && p.category.id === product.category.id)
    .sort((a, b) => sameSub(b) - sameSub(a))
    .slice(0, 4)
  if (!items.length) return null
  return (
    <section aria-labelledby="similar" className={s.block}>
      <h2 id="similar">{t.shop.product.similar}</h2>
      <div className={s.similar}>{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
    </section>
  )
}

function Details({ product, period, setPeriod }: { product: ProductView; period: Period | null; setPeriod: (p: Period | null) => void }) {
  const { t, f, l } = useI18n()
  const toast = useToast()
  const bag = useBag()
  const [params] = useSearchParams()
  const [wanted, setWanted] = useState(() => Math.max(1, Math.floor(Number(params.get('quantity'))) || 1))
  const [dateError, setDateError] = useState(false)
  const picker = useRef<HTMLButtonElement>(null)

  const max = period ? product.available : product.capacity
  const quantity = Math.max(1, Math.min(wanted, max))
  const days = period ? periodDays(period) : 0
  const total = product.dailyRate * quantity * days
  const inBag = bag.lines.find((l) => l.productId === product.id)?.quantity ?? 0
  const sameDates = period != null && bag.period?.start === period.start && bag.period.end === period.end
  const soldOut = max < 1
  // What is already in the bag counts against what is free.
  const full = period != null && !soldOut && inBag >= max

  const add = () => {
    if (!period) {
      setDateError(true)
      picker.current?.focus()
      picker.current?.scrollIntoView({ block: 'center' })
      return
    }
    const next = Math.min(max, inBag + quantity)
    bagActions.setPeriod(period)
    bagActions.setLine({ productId: product.id, slug: product.slug, quantity: next })
    toast(t.shop.product.added(l(product.name), next), { action: <Link to="/bag">{t.shop.product.viewBag}</Link> })
  }

  const addButton = (
    <Button block onClick={add} disabled={soldOut || full}>
      {soldOut ? t.shop.product.notAvailable : full ? t.shop.product.allInBag : t.shop.product.addToBag}
    </Button>
  )

  return (
    <>
      <div className={s.buy}>
        <LineTag line={product.category.line} name={t.shop.product.categoryPath(l(product.category.name), l(product.subcategory.name))} />
        <h1>{l(product.name)}</h1>
        <p className={s.brand}>{product.brand}</p>
        <p className={s.rate}><strong>{f.money(product.dailyRate)}</strong> {t.common.perDay}</p>
        <p>{l(product.description)}</p>
        <div className={s.form}>
          <DateRangePicker ref={picker} value={period} onChange={(p) => { setDateError(false); setPeriod(p) }} error={dateError && !period ? t.shop.product.chooseDatesFirst : undefined} />
          <QuantityStepper value={quantity} onChange={setWanted} max={Math.max(1, max)} disabled={soldOut} />
          <p className={s.stock} aria-live="polite">
            {!period
              ? t.shop.product.weHave(product.capacity)
              : soldOut
                ? <span className={s.none}>{t.shop.product.nothingFree}</span>
                : t.shop.product.freeForDates(product.available)}
          </p>
          {period && !soldOut && (
            <div className={s.total} aria-live="polite">
              <span>{t.shop.product.sum(f.days(days), f.money(product.dailyRate), quantity)}</span>
              <strong>{f.money(total)}</strong>
            </div>
          )}
          {addButton}
          {bag.lines.length > 0 && period && bag.period && !sameDates && (
            <p className={s.note}>{t.shop.product.oneSetOfDates(f.period(bag.period))}</p>
          )}
          <p className={s.note}>{t.shop.product.payAtPickup}</p>
        </div>
      </div>

      <div className={s.sticky}>
        <p>
          <strong>{f.money(period && !soldOut ? total : product.dailyRate)}</strong>
          <span>{period && !soldOut ? t.shop.product.forDays(f.days(days)) : t.common.perDay}</span>
        </p>
        {addButton}
      </div>
    </>
  )
}

export default function Product() {
  const { t, f, l } = useI18n()
  const { slug = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const bag = useBag()
  const period = validPeriod(params.get('start'), params.get('end')) ?? bag.period
  const query = useProduct(slug, period ?? undefined)
  const product = query.data
  useDocumentTitle(product ? l(product.name) : t.shop.gear.documentTitle)

  const setPeriod = (p: Period | null) => {
    // Clearing has to drop the bag's dates too, or they would reappear here.
    if (!p) bagActions.setPeriod(null)
    else if (bag.lines.length === 0) bagActions.setPeriod(p)
    setParams((prev) => withParams(prev, { start: p?.start, end: p?.end }), { replace: true, preventScrollReset: true })
  }

  if (!product) {
    if (query.error) {
      return (
        <div className="wrap page">
          {query.error instanceof GearError && query.error.code === 'not_found'
            ? <EmptyState title={t.shop.product.notFoundTitle} action={<LinkButton to="/gear">{t.shop.product.browseAll}</LinkButton>}>{t.shop.product.notFoundBody}</EmptyState>
            : <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
        </div>
      )
    }
    return <div className={`wrap page ${s.top}`}><Skeleton height={480} /><Skeleton height={480} /></div>
  }

  return (
    <div className={`wrap page ${s.page}`}>
      <nav aria-label={t.shop.product.breadcrumb} className={s.crumbs}>
        <Link to="/gear">{t.common.allGear}</Link><span aria-hidden="true">/</span>
        <Link to={`/gear?category=${product.category.slug}`}>{l(product.category.name)}</Link><span aria-hidden="true">/</span>
        <Link to={`/gear?category=${product.category.slug}&subcategory=${product.subcategory.slug}`}>{l(product.subcategory.name)}</Link>
      </nav>
      <div className={s.top}>
        <div className={`on-floor ${s.stage}`}>
          <GearStage key={product.id} shape={product.shape} colors={product.colors} line={product.category.line} className={s.canvas} />
        </div>
        <Details key={product.id} product={product} period={period} setPeriod={setPeriod} />
      </div>

      <section aria-labelledby="availability" className={s.block}>
        <h2 id="availability">{t.shop.product.calendarTitle}</h2>
        <p className={s.lede}>{t.shop.product.calendarLede}</p>
        <div className={s.calendar}>
          <AvailabilityCalendar key={product.id} product={product} period={period} onChange={setPeriod} />
        </div>
      </section>

      <div className={`${s.block} ${s.facts}`}>
        <section aria-labelledby="specs">
          <h2 id="specs">{t.shop.product.specs}</h2>
          <dl>
            {product.specs.map((spec, i) => <div key={i}><dt>{l(spec.label)}</dt><dd>{l(spec.value)}</dd></div>)}
          </dl>
        </section>
        <section aria-labelledby="value" className={s.value}>
          <h2 id="value">{t.shop.product.replacementValue}</h2>
          <p className={s.amount}>{f.money(product.replacementValue)}</p>
          <p>{t.shop.product.replacementBody}</p>
        </section>
      </div>

      <Similar product={product} />
    </div>
  )
}
