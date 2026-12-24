import { localToday, type OrderView } from '@anytimegear/core'
import { useI18n } from '../../i18n/index.tsx'
import { cx } from '../../ui/cx.ts'
import { timeline } from './orders.ts'
import s from './Rentals.module.css'

const pct = (n: number) => `${(n * 100).toFixed(2)}%`

/** The rental painted as a court line. Decorative: the same facts are written beside it. */
export function TimeBar({ order }: { order: OrderView }) {
  const { t, f } = useI18n()
  const bar = timeline(order, localToday())
  const late = order.phase === 'overdue'
  return (
    <div className={cx(s.time, s[order.phase])} aria-hidden="true">
      {order.phase === 'active' && bar.today != null && (
        <span className={s.now} style={{ left: pct(bar.today), transform: `translateX(-${pct(bar.today)})` }}>{t.account.timeBar.today}</span>
      )}
      <div className={s.track}>
        <span className={s.booked} style={{ width: pct(bar.booked) }} />
        <span className={s.elapsed} style={{ width: pct(Math.min(bar.elapsed, bar.booked)) }} />
        {late && <span className={s.over} style={{ left: pct(bar.booked), width: pct(1 - bar.booked) }} />}
        {bar.today != null && <span className={s.marker} style={{ left: pct(bar.today) }} />}
      </div>
      <div className={s.ends}>
        <span>{late ? t.account.timeBar.startAndDue(f.date(order.start), f.date(order.end)) : f.date(order.start)}</span>
        <span>{late ? t.account.timeBar.today : f.date(order.end)}</span>
      </div>
    </div>
  )
}
