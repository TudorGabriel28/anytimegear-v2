import { GearError, type ProductView } from '@anytimegear/core'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { productQueryOptions, useCreateOrder } from '../api/queries.ts'
import { signInPath } from '../auth/next.ts'
import { useSession } from '../auth/session.tsx'
import { bagActions, useBag, type BagLine } from '../bag/bag.ts'
import { GearThumb } from '../gear3d/index.tsx'
import { useErrorText, useI18n } from '../i18n/index.tsx'
import { carrySearch } from '../search/params.ts'
import { Button, LinkButton } from '../ui/Button.tsx'
import { DateRangePicker } from '../ui/DateRangePicker.tsx'
import { periodDays } from '../ui/format.ts'
import { PageTitle } from '../ui/PageTitle.tsx'
import { QuantityStepper } from '../ui/QuantityStepper.tsx'
import { EmptyState, ErrorState, Skeleton } from '../ui/States.tsx'
import s from './Bag.module.css'

interface Row { line: BagLine; product?: ProductView; error: Error | null; refetch: () => void }

const isGone = (error: Error | null) => error instanceof GearError && error.code === 'not_found'
/** A line that stops the reservation: gone, or more wanted than is free. */
const isShort = (row: Row, dated: boolean) =>
  isGone(row.error) || (dated && row.product != null && row.line.quantity > row.product.available)

function Line({ row, days, search }: { row: Row; days: number; search: string }) {
  const { t, f, l } = useI18n()
  const { line, product, error } = row
  if (isGone(error)) {
    return (
      <li className={s.line}>
        <div className={s.short} role="alert">
          <p>{t.shop.bag.gone}</p>
          <Button size="sm" variant="secondary" onClick={() => bagActions.remove(line.productId)}>{t.shop.bag.removeIt}</Button>
        </div>
      </li>
    )
  }
  if (!product) {
    return <li className={s.line}><div className={s.wide}>{error ? <ErrorState error={error} onRetry={row.refetch} /> : <Skeleton height={104} />}</div></li>
  }
  const short = days > 0 && line.quantity > product.available
  return (
    <li className={s.line}>
      <div className={s.media}><div className={s.thumb}><GearThumb shape={product.shape} colors={product.colors} alt="" /></div></div>
      <div className={s.info}>
        <h2><Link to={{ pathname: `/gear/${product.slug}`, search }}>{l(product.name)}</Link></h2>
        <p>{days > 0 ? t.shop.bag.perDayFor(f.money(product.dailyRate), f.days(days)) : t.shop.bag.perDay(f.money(product.dailyRate))}</p>
      </div>
      <div className={s.controls}>
        <QuantityStepper label={t.shop.bag.quantityOf(l(product.name))} hideLabel value={line.quantity}
          max={Math.max(line.quantity, days > 0 ? product.available : product.capacity)}
          onChange={(quantity) => bagActions.setLine({ ...line, quantity })} />
        <button type="button" className={s.remove} onClick={() => bagActions.remove(line.productId)}>
          <span aria-hidden="true">{t.common.remove}</span>
          <span className="sr-only">{t.shop.bag.removeName(l(product.name))}</span>
        </button>
      </div>
      <p className={s.sum}>{days > 0 ? f.money(product.dailyRate * line.quantity * days) : ''}</p>
      {short && (
        <div className={s.short} role="alert">
          <p>{product.available === 0 ? t.shop.bag.noneFree : t.shop.bag.onlyFree(product.available)}</p>
          {product.available === 0
            ? <Button size="sm" variant="secondary" onClick={() => bagActions.remove(line.productId)}>{t.shop.bag.removeIt}</Button>
            : <Button size="sm" variant="secondary" onClick={() => bagActions.setLine({ ...line, quantity: product.available })}>{t.shop.bag.changeTo(product.available)}</Button>}
        </div>
      )}
    </li>
  )
}

export default function Bag() {
  const { t, f, l } = useI18n()
  const errorText = useErrorText()
  const { period, lines } = useBag()
  const { user, loading } = useSession()
  const navigate = useNavigate()
  const client = useQueryClient()
  const createOrder = useCreateOrder()
  const [needDates, setNeedDates] = useState(false)

  const results = useQueries({ queries: lines.map((l) => productQueryOptions(l.slug, period ?? undefined)) })
  const rows: Row[] = lines.map((line, i) => ({
    line,
    product: results[i]?.data,
    error: results[i]?.error ?? null,
    refetch: () => void results[i]?.refetch(),
  }))
  const days = period ? periodDays(period) : 0
  const checking = results.some((r) => r.isFetching)
  const unloaded = rows.some((r) => !r.product)
  const blocked = rows.some((r) => isShort(r, period != null))
  const total = rows.reduce((sum, r) => sum + (r.product ? r.product.dailyRate * r.line.quantity * days : 0), 0)

  if (!lines.length) {
    return (
      <div className="wrap page">
        <PageTitle title={t.shop.bag.title} />
        <EmptyState title={t.shop.bag.emptyTitle} action={<LinkButton to="/gear">{t.common.browseGear}</LinkButton>}>
          {t.shop.bag.emptyBody}
        </EmptyState>
      </div>
    )
  }

  const reserve = () => {
    if (!period) return setNeedDates(true)
    if (!user) return void navigate(signInPath('/bag'))
    createOrder.mutate(
      { ...period, items: lines.map(({ productId, quantity }) => ({ productId, quantity })) },
      {
        onSuccess: (order) => {
          void Promise.resolve(navigate(`/reserved/${order.id}`)).then(() => bagActions.clear())
        },
        // Stock moved since we last looked: ask again so the short line shows up.
        onError: () => void client.invalidateQueries({ queryKey: ['product'] }),
      },
    )
  }

  return (
    <div className="wrap page">
      <PageTitle title={t.shop.bag.title}>{t.shop.bag.lede}</PageTitle>
      <div className={s.layout}>
        <div>
          <DateRangePicker className={s.dates} label={t.shop.bag.rentalDates} value={period}
            onChange={(p) => { setNeedDates(false); createOrder.reset(); bagActions.setPeriod(p) }}
            error={needDates && !period ? t.shop.bag.chooseDatesToReserve : undefined} />
          <ul role="list" className={s.lines}>
            {rows.map((row) => <Line key={row.line.productId} row={row} days={days} search={carrySearch(period, row.line.quantity)} />)}
          </ul>
        </div>
        <aside className={s.summary} aria-label={t.shop.bag.summary}>
          <h2>{t.shop.bag.summary}</h2>
          {period ? (
            <>
              <dl>
                {rows.map((r) => r.product && (
                  <div key={r.line.productId}>
                    <dt>{t.shop.bag.lineName(l(r.product.name), r.line.quantity)}</dt>
                    <dd>{f.money(r.product.dailyRate * r.line.quantity * days)}</dd>
                  </div>
                ))}
              </dl>
              <p className={s.total}><span>{t.shop.bag.totalFor(f.days(days))}</span><strong>{f.money(total)}</strong></p>
            </>
          ) : <p>{t.shop.bag.chooseDates}</p>}
          {createOrder.error && <p className={s.error} role="alert">{errorText(createOrder.error)}</p>}
          {blocked && <p className={s.error}>{t.shop.bag.fixItems}</p>}
          <Button block onClick={reserve} loading={createOrder.isPending} disabled={loading || blocked || unloaded || (period != null && checking)}>
            {t.shop.bag.reserve}
          </Button>
          <p className={s.note}>{user ? t.shop.bag.nothingNow : t.shop.bag.signInFirst}</p>
        </aside>
      </div>
    </div>
  )
}
