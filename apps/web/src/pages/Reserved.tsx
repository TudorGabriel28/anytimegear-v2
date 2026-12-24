import { useParams } from 'react-router'
import { useOrders } from '../api/queries.ts'
import { LinkButton } from '../ui/Button.tsx'
import { formatDateLong, formatDays, formatMoney } from '../ui/format.ts'
import { EmptyState, ErrorState, Skeleton } from '../ui/States.tsx'
import { useDocumentTitle } from '../ui/useDocumentTitle.ts'
import s from './Reserved.module.css'

export default function Reserved() {
  const { id } = useParams()
  const orders = useOrders()
  const order = orders.data?.find((o) => o.id === id)
  useDocumentTitle('Reservation')

  if (orders.isPending || (!order && orders.isFetching)) return <div className="wrap page"><Skeleton height={360} /></div>
  if (orders.error) return <div className="wrap page"><ErrorState error={orders.error} onRetry={() => void orders.refetch()} /></div>
  if (!order) {
    return (
      <div className="wrap page">
        <EmptyState title="We cannot find that reservation" action={<LinkButton to="/rentals">My rentals</LinkButton>}>
          It may belong to a different account.
        </EmptyState>
      </div>
    )
  }

  return (
    <div className={`wrap page ${s.page}`}>
      <div className={`on-floor ${s.ticket}`}>
        <h1>{order.status === 'cancelled' ? 'Reservation cancelled' : 'Gear reserved'}</h1>
        <p className={s.ref}>Reference <strong>{order.reference}</strong></p>
      </div>
      <dl className={s.facts}>
        <div><dt>Pick up</dt><dd>{formatDateLong(order.start)}</dd></div>
        <div><dt>Return</dt><dd>{formatDateLong(order.end)}</dd></div>
        <div><dt>Due at pickup</dt><dd>{formatMoney(order.total)}</dd></div>
      </dl>
      <ul role="list" className={s.lines}>
        {order.lines.map((l) => (
          <li key={l.productId}>
            <span>{l.productName} × {l.quantity}</span>
            <span>{formatMoney(l.dailyRate * l.quantity * order.days)}</span>
          </li>
        ))}
      </ul>
      <p className={s.note}>{formatDays(order.days)} in total. Bring your reference when you collect the gear. You can cancel for free before the start day.</p>
      <div className={s.actions}>
        <LinkButton to="/rentals">My rentals</LinkButton>
        <LinkButton to="/gear" variant="secondary">Keep browsing</LinkButton>
      </div>
    </div>
  )
}
