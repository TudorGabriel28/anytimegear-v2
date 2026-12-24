import { daysInclusive, localToday, type OrderView } from '@anytimegear/core'
import { useState } from 'react'
import { useCancelOrder, useOrders } from '../../api/queries.ts'
import { GearThumb } from '../../gear3d/index.tsx'
import { Button, LinkButton } from '../../ui/Button.tsx'
import { cx } from '../../ui/cx.ts'
import { formatDate, formatDays, formatMoney, formatPeriod } from '../../ui/format.ts'
import { PageTitle } from '../../ui/PageTitle.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../ui/States.tsx'
import { useToast } from '../../ui/Toast.tsx'
import { ConfirmDialog } from './ConfirmDialog.tsx'
import { groupOrders, PHASE_LABEL } from './orders.ts'
import s from './Rentals.module.css'
import { TimeBar } from './TimeBar.tsx'

function status(order: OrderView): string {
  const today = localToday()
  switch (order.phase) {
    case 'overdue': return `Overdue by ${formatDays(daysInclusive(order.end, today) - 1)}`
    case 'active': return order.end === today ? 'Due back today' : `Out now, due back ${formatDate(order.end)}`
    case 'upcoming': {
      const wait = daysInclusive(today, order.start) - 1
      return wait === 1 ? 'Pickup tomorrow' : `Pickup in ${formatDays(wait)}`
    }
    default: return PHASE_LABEL[order.phase]
  }
}

function Rental({ order, onCancel }: { order: OrderView; onCancel: (order: OrderView) => void }) {
  return (
    <li className={cx(s.order, order.phase === 'overdue' && s.late, order.phase === 'cancelled' && s.dropped)}>
      <div className={s.head}>
        <h3>{order.reference}</h3>
        <p className={s.status}>{status(order)}</p>
        <p className={s.period}>{formatPeriod(order)}, {formatDays(order.days)}</p>
      </div>
      {order.phase === 'overdue' && (
        <p className={s.warning}>
          This was due back on {formatDate(order.end)}. Bring everything to the shop today. It stays on your account until staff mark it returned.
        </p>
      )}
      {order.phase !== 'cancelled' && <TimeBar order={order} />}
      <ul role="list" className={s.lines}>
        {order.lines.map((line) => (
          <li key={line.productId}>
            <span className={s.thumb}><GearThumb shape={line.shape} colors={line.colors} alt="" /></span>
            <span className={s.name}>{line.productName}{line.quantity > 1 && ` × ${line.quantity}`}</span>
            <span>{formatMoney(line.dailyRate * line.quantity * order.days)}</span>
          </li>
        ))}
      </ul>
      <div className={s.foot}>
        <p><span>{order.phase === 'cancelled' ? 'Total, not charged' : 'Total'}</span> <strong>{formatMoney(order.total)}</strong></p>
        {order.phase === 'upcoming' && (
          <Button size="sm" variant="secondary" onClick={() => onCancel(order)}>
            Cancel rental<span className="sr-only"> {order.reference}</span>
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
  const [target, setTarget] = useState<OrderView | null>(null)

  const close = () => { setTarget(null); cancel.reset() }
  const confirm = () => {
    if (!target) return
    cancel.mutate(target.id, {
      onSuccess: () => {
        toast(`Rental ${target.reference} cancelled.`)
        close()
        document.getElementById('main')?.focus({ preventScroll: true })
      },
    })
  }

  const groups = groupOrders(orders.data ?? [])
  const sections = [
    { id: 'out', title: 'Out now', list: groups.out },
    { id: 'upcoming', title: 'Upcoming', list: groups.upcoming },
    { id: 'past', title: 'Past', list: groups.past },
  ].filter((g) => g.list.length)

  return (
    <div className="wrap page">
      <PageTitle title="My rentals" />
      {orders.data ? (
        sections.length ? sections.map((g) => (
          <section key={g.id} className={s.group} aria-labelledby={`group-${g.id}`}>
            <h2 id={`group-${g.id}`}>{g.title}</h2>
            <ul role="list">{g.list.map((o) => <Rental key={o.id} order={o} onCancel={setTarget} />)}</ul>
          </section>
        )) : (
          <EmptyState title="No rentals yet" action={<LinkButton to="/gear">Browse gear</LinkButton>}>
            Pick your gear and dates, then reserve. It shows up here and you pay at pickup.
          </EmptyState>
        )
      ) : orders.error ? (
        <ErrorState error={orders.error} onRetry={() => void orders.refetch()} />
      ) : (
        <div aria-busy="true" className={s.loading}><Skeleton height={220} /><Skeleton height={220} /></div>
      )}
      <ConfirmDialog open={target != null} title="Cancel this rental?" confirmLabel="Cancel rental" cancelLabel="Keep rental"
        busy={cancel.isPending} error={cancel.error} onConfirm={confirm} onClose={close}>
        {target && <p>{target.reference}, {formatPeriod(target)}. The gear goes back on the shelf for others. You cannot undo this.</p>}
      </ConfirmDialog>
    </div>
  )
}
