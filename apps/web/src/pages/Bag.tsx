import { GearError, type ProductView } from '@anytimegear/core'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { productQueryOptions, useCreateOrder } from '../api/queries.ts'
import { signInPath } from '../auth/next.ts'
import { useSession } from '../auth/session.tsx'
import { bagActions, useBag, type BagLine } from '../bag/bag.ts'
import { GearThumb } from '../gear3d/index.tsx'
import { carrySearch } from '../search/params.ts'
import { Button, LinkButton } from '../ui/Button.tsx'
import { DateRangePicker } from '../ui/DateRangePicker.tsx'
import { formatDays, formatMoney, periodDays } from '../ui/format.ts'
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
  const { line, product, error } = row
  if (isGone(error)) {
    return (
      <li className={s.line}>
        <div className={s.short} role="alert">
          <p>One item is no longer offered.</p>
          <Button size="sm" variant="secondary" onClick={() => bagActions.remove(line.productId)}>Remove it</Button>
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
        <h2><Link to={{ pathname: `/gear/${product.slug}`, search }}>{product.name}</Link></h2>
        <p>{formatMoney(product.dailyRate)} per day{days > 0 && `, ${formatDays(days)}`}</p>
      </div>
      <div className={s.controls}>
        <QuantityStepper label={`Quantity of ${product.name}`} hideLabel value={line.quantity}
          max={Math.max(line.quantity, days > 0 ? product.available : product.capacity)}
          onChange={(quantity) => bagActions.setLine({ ...line, quantity })} />
        <button type="button" className={s.remove} onClick={() => bagActions.remove(line.productId)}>
          Remove<span className="sr-only"> {product.name}</span>
        </button>
      </div>
      <p className={s.sum}>{days > 0 ? formatMoney(product.dailyRate * line.quantity * days) : ''}</p>
      {short && (
        <div className={s.short} role="alert">
          <p>{product.available === 0 ? 'None free for these dates.' : `Only ${product.available} free for these dates.`}</p>
          {product.available === 0
            ? <Button size="sm" variant="secondary" onClick={() => bagActions.remove(line.productId)}>Remove it</Button>
            : <Button size="sm" variant="secondary" onClick={() => bagActions.setLine({ ...line, quantity: product.available })}>Change to {product.available}</Button>}
        </div>
      )}
    </li>
  )
}

export default function Bag() {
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
        <PageTitle title="Your bag" />
        <EmptyState title="Nothing in your bag yet" action={<LinkButton to="/gear">Browse gear</LinkButton>}>
          Add gear from its page. Everything in one bag shares the same dates.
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
      <PageTitle title="Your bag">One set of dates for everything in it.</PageTitle>
      <div className={s.layout}>
        <div>
          <DateRangePicker className={s.dates} label="Rental dates" value={period}
            onChange={(p) => { setNeedDates(false); createOrder.reset(); bagActions.setPeriod(p) }}
            error={needDates && !period ? 'Choose your dates to reserve.' : undefined} />
          <ul role="list" className={s.lines}>
            {rows.map((row) => <Line key={row.line.productId} row={row} days={days} search={carrySearch(period, row.line.quantity)} />)}
          </ul>
        </div>
        <aside className={s.summary} aria-label="Summary">
          <h2>Summary</h2>
          {period ? (
            <>
              <dl>
                {rows.map((r) => r.product && (
                  <div key={r.line.productId}>
                    <dt>{r.product.name}{r.line.quantity > 1 && ` × ${r.line.quantity}`}</dt>
                    <dd>{formatMoney(r.product.dailyRate * r.line.quantity * days)}</dd>
                  </div>
                ))}
              </dl>
              <p className={s.total}><span>Total for {formatDays(days)}</span><strong>{formatMoney(total)}</strong></p>
            </>
          ) : <p>Choose dates to see the total.</p>}
          {createOrder.error && <p className={s.error} role="alert">{createOrder.error.message}</p>}
          {blocked && <p className={s.error}>Fix the marked items before reserving.</p>}
          <Button block onClick={reserve} loading={createOrder.isPending} disabled={loading || blocked || unloaded || (period != null && checking)}>
            Reserve gear
          </Button>
          <p className={s.note}>{user ? 'Nothing to pay now. You pay at pickup.' : 'You will be asked to sign in first. You pay at pickup.'}</p>
        </aside>
      </div>
    </div>
  )
}
