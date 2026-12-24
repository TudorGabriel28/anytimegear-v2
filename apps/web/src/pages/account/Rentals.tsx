import { daysInclusive, localToday, type OrderView } from '@anytimegear/core'
import { useState } from 'react'
import { useCancelOrder, useOrders } from '../../api/queries.ts'
import { GearThumb } from '../../gear3d/index.tsx'
import { useI18n } from '../../i18n/index.tsx'
import { Button, LinkButton } from '../../ui/Button.tsx'
import { cx } from '../../ui/cx.ts'
import { PageTitle } from '../../ui/PageTitle.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../ui/States.tsx'
import { useToast } from '../../ui/Toast.tsx'
import { ConfirmDialog } from './ConfirmDialog.tsx'
import { groupOrders } from './orders.ts'
import s from './Rentals.module.css'
import { TimeBar } from './TimeBar.tsx'

function useStatus() {
  const { t, f } = useI18n()
  const words = t.account.rentals
  return (order: OrderView): string => {
    const today = localToday()
    switch (order.phase) {
      case 'overdue': return words.overdueBy(f.days(daysInclusive(order.end, today) - 1))
      case 'active': return order.end === today ? words.dueToday : words.outUntil(f.date(order.end))
      case 'upcoming': {
        const wait = daysInclusive(today, order.start) - 1
        return wait === 1 ? words.pickupTomorrow : words.pickupIn(f.days(wait))
      }
      default: return t.account.phase[order.phase]
    }
  }
}

function Rental({ order, onCancel }: { order: OrderView; onCancel: (order: OrderView) => void }) {
  const { t, f, l } = useI18n()
  const words = t.account.rentals
  const status = useStatus()
  return (
    <li className={cx(s.order, order.phase === 'overdue' && s.late, order.phase === 'cancelled' && s.dropped)}>
      <div className={s.head}>
        <h3>{order.reference}</h3>
        <p className={s.status}>{status(order)}</p>
        <p className={s.period}>{words.periodLine(f.period(order), f.days(order.days))}</p>
      </div>
      {order.phase === 'overdue' && (
        <p className={s.warning}>
          {words.lateWarning(f.date(order.end))}
        </p>
      )}
      {order.phase !== 'cancelled' && <TimeBar order={order} />}
      <ul role="list" className={s.lines}>
        {order.lines.map((line) => (
          <li key={line.productId}>
            <span className={s.thumb}><GearThumb shape={line.shape} colors={line.colors} alt="" /></span>
            <span className={s.name}>{l(line.productName)}{line.quantity > 1 && ` × ${line.quantity}`}</span>
            <span>{f.money(line.dailyRate * line.quantity * order.days)}</span>
          </li>
        ))}
      </ul>
      <div className={s.foot}>
        <p><span>{order.phase === 'cancelled' ? words.notCharged : words.total}</span> <strong>{f.money(order.total)}</strong></p>
        {order.phase === 'upcoming' && (
          <Button size="sm" variant="secondary" aria-label={words.cancelLabel(order.reference)} onClick={() => onCancel(order)}>
            {words.cancel}
          </Button>
        )}
      </div>
    </li>
  )
}

export default function Rentals() {
  const orders = useOrders()
  const cancel = useCancelOrder()
  const toast = useToast()
  const { t, f } = useI18n()
  const words = t.account.rentals
  const [target, setTarget] = useState<OrderView | null>(null)

  const close = () => { setTarget(null); cancel.reset() }
  const confirm = () => {
    if (!target) return
    cancel.mutate(target.id, {
      onSuccess: () => {
        toast(words.cancelled(target.reference))
        close()
        document.getElementById('main')?.focus({ preventScroll: true })
      },
    })
  }

  const groups = groupOrders(orders.data ?? [])
  const sections = [
    { id: 'out', title: words.out, list: groups.out },
    { id: 'upcoming', title: words.upcoming, list: groups.upcoming },
    { id: 'past', title: words.past, list: groups.past },
  ].filter((g) => g.list.length)

  return (
    <div className="wrap page">
      <PageTitle title={words.title} />
      {orders.data ? (
        sections.length ? sections.map((g) => (
          <section key={g.id} className={s.group} aria-labelledby={`group-${g.id}`}>
            <h2 id={`group-${g.id}`}>{g.title}</h2>
            <ul role="list">{g.list.map((o) => <Rental key={o.id} order={o} onCancel={setTarget} />)}</ul>
          </section>
        )) : (
          <EmptyState title={words.emptyTitle} action={<LinkButton to="/gear">{words.browse}</LinkButton>}>
            {words.emptyBody}
          </EmptyState>
        )
      ) : orders.error ? (
        <ErrorState error={orders.error} onRetry={() => void orders.refetch()} />
      ) : (
        <div aria-busy="true" className={s.loading}><Skeleton height={220} /><Skeleton height={220} /></div>
      )}
      <ConfirmDialog open={target != null} title={words.cancelTitle} confirmLabel={words.cancel} cancelLabel={words.keep}
        busy={cancel.isPending} error={cancel.error} onConfirm={confirm} onClose={close}>
        {target && <p>{words.cancelBody(target.reference, f.period(target))}</p>}
      </ConfirmDialog>
    </div>
  )
}
