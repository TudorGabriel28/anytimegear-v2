import { useParams } from 'react-router'
import { useOrders } from '../api/queries.ts'
import { useI18n } from '../i18n/index.tsx'
import { LinkButton } from '../ui/Button.tsx'
import { EmptyState, ErrorState, Skeleton } from '../ui/States.tsx'
import { useDocumentTitle } from '../ui/useDocumentTitle.ts'
import s from './Reserved.module.css'

export default function Reserved() {
  const { t, f, l } = useI18n()
  const { id } = useParams()
  const orders = useOrders()
  const order = orders.data?.find((o) => o.id === id)
  useDocumentTitle(t.shop.reserved.documentTitle)

  if (orders.isPending || (!order && orders.isFetching)) return <div className="wrap page"><Skeleton height={360} /></div>
  if (orders.error) return <div className="wrap page"><ErrorState error={orders.error} onRetry={() => void orders.refetch()} /></div>
  if (!order) {
    return (
      <div className="wrap page">
        <EmptyState title={t.shop.reserved.missingTitle} action={<LinkButton to="/rentals">{t.common.myRentals}</LinkButton>}>
          {t.shop.reserved.missingBody}
        </EmptyState>
      </div>
    )
  }

  return (
    <div className={`wrap page ${s.page}`}>
      <div className={`on-floor ${s.ticket}`}>
        <h1>{order.status === 'cancelled' ? t.shop.reserved.cancelled : t.shop.reserved.done}</h1>
        <p className={s.ref}>{t.shop.reserved.reference} <strong>{order.reference}</strong></p>
      </div>
      <dl className={s.facts}>
        <div><dt>{t.shop.reserved.pickUp}</dt><dd>{f.dateLong(order.start)}</dd></div>
        <div><dt>{t.shop.reserved.return}</dt><dd>{f.dateLong(order.end)}</dd></div>
        <div><dt>{t.shop.reserved.due}</dt><dd>{f.money(order.total)}</dd></div>
      </dl>
      <ul role="list" className={s.lines}>
        {order.lines.map((line) => (
          <li key={line.productId}>
            <span>{l(line.productName)} × {line.quantity}</span>
            <span>{f.money(line.dailyRate * line.quantity * order.days)}</span>
          </li>
        ))}
      </ul>
      <p className={s.note}>{t.shop.reserved.note(f.days(order.days))}</p>
      <div className={s.actions}>
        <LinkButton to="/rentals">{t.common.myRentals}</LinkButton>
        <LinkButton to="/gear" variant="secondary">{t.shop.reserved.keepBrowsing}</LinkButton>
      </div>
    </div>
  )
}
