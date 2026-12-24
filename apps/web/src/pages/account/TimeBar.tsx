import { localToday, type OrderView } from '@anytimegear/core'
import { cx } from '../../ui/cx.ts'
import { formatDate } from '../../ui/format.ts'
import { timeline } from './orders.ts'
import s from './Rentals.module.css'

const pct = (n: number) => `${(n * 100).toFixed(2)}%`

/** The rental painted as a court line. Decorative: the same facts are written beside it. */
export function TimeBar({ order }: { order: OrderView }) {
  const bar = timeline(order, localToday())
  const late = order.phase === 'overdue'
  return (
    <div className={cx(s.time, s[order.phase])} aria-hidden="true">
      {order.phase === 'active' && bar.today != null && (
        <span className={s.now} style={{ left: pct(bar.today), transform: `translateX(-${pct(bar.today)})` }}>Today</span>
      )}
      <div className={s.track}>
        <span className={s.booked} style={{ width: pct(bar.booked) }} />
        <span className={s.elapsed} style={{ width: pct(Math.min(bar.elapsed, bar.booked)) }} />
        {late && <span className={s.over} style={{ left: pct(bar.booked), width: pct(1 - bar.booked) }} />}
        {bar.today != null && <span className={s.marker} style={{ left: pct(bar.today) }} />}
      </div>
      <div className={s.ends}>
        <span>{formatDate(order.start)}{late && `, due ${formatDate(order.end)}`}</span>
        <span>{late ? 'Today' : formatDate(order.end)}</span>
      </div>
    </div>
  )
}
