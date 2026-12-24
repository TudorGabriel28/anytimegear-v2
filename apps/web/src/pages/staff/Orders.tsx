import { localToday, type OrderPhase, type StaffOrderView } from '@anytimegear/core'
import { Fragment, useState } from 'react'
import { useReturnOrder, useStaffOrders } from '../../api/queries.ts'
import { GearThumb } from '../../gear3d/index.tsx'
import { useI18n } from '../../i18n/index.tsx'
import { Button } from '../../ui/Button.tsx'
import { cx } from '../../ui/cx.ts'
import { Input } from '../../ui/Field.tsx'
import { PageTitle } from '../../ui/PageTitle.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../ui/States.tsx'
import { useToast } from '../../ui/Toast.tsx'
import { ConfirmDialog } from '../account/ConfirmDialog.tsx'
import { customerName, searchOrders, sortOrders, type PhaseFilter, type Sort, type SortKey } from './orderTable.ts'
import { SortHeader } from './SortHeader.tsx'
import s from './Staff.module.css'
import { StaffNav } from './StaffNav.tsx'
import t from './Table.module.css'

const PHASES: OrderPhase[] = ['active', 'overdue', 'upcoming', 'returned', 'cancelled']
const canReturn = (o: StaffOrderView) => o.phase === 'active' || o.phase === 'overdue'
const units = (o: StaffOrderView) => o.lines.reduce((n, l) => n + l.quantity, 0)

function Urgent({ title, empty, orders, late, onReturn }: {
  title: string; empty: string; orders: StaffOrderView[]; late?: boolean; onReturn: (o: StaffOrderView) => void
}) {
  const { t, f } = useI18n()
  const words = t.staff.orders
  return (
    <section className={cx(late && orders.length > 0 && s.overdue)} aria-label={title}>
      <h2>{words.urgentHeading(title, orders.length)}</h2>
      {orders.length === 0 ? <p className={s.none}>{empty}</p> : (
        <ul role="list">
          {orders.map((o) => (
            <li key={o.id}>
              <p>
                <strong>{o.reference}, {customerName(o)}</strong>
                <span>{late && <>{words.due(f.date(o.end))} </>}{words.items(units(o))} <a href={`tel:${o.customer.phone}`}>{o.customer.phone}</a></span>
              </p>
              <Button size="sm" variant="secondary" aria-label={words.markReturnedLabel(o.reference)} onClick={() => onReturn(o)}>
                {words.markReturned}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Rows({ order, onReturn }: { order: StaffOrderView; onReturn: (o: StaffOrderView) => void }) {
  const { t: i18n, f, l } = useI18n()
  const words = i18n.staff.orders
  const [open, setOpen] = useState(false)
  const detail = `lines-${order.id}`
  const late = order.phase === 'overdue' && t.lateRow
  return (
    <Fragment>
      <tr role="row" className={cx(late)}>
        <th role="rowheader" scope="row" className={t.main}>
          <button type="button" className={t.link} aria-label={words.detailsLabel(order.reference)} aria-expanded={open} aria-controls={open ? detail : undefined} onClick={() => setOpen((v) => !v)}>
            {order.reference}<span aria-hidden="true">{open ? '−' : '+'}</span>
          </button>
        </th>
        <td role="cell" data-label={words.customer}><span>{customerName(order)}<span className={t.sub}>{order.customer.email}</span></span></td>
        <td role="cell" data-label={words.starts}>{f.date(order.start)}</td>
        <td role="cell" data-label={words.dueBack}>{f.date(order.end)}</td>
        <td role="cell" data-label={words.total} className={t.numeric}>{f.money(order.total)}</td>
        <td role="cell" data-label={words.status}><span className={cx(s.phase, s[`p-${order.phase}`])}>{i18n.account.phase[order.phase]}</span></td>
        <td role="cell">
          {canReturn(order) && (
            <div className={t.actions}>
              <Button size="sm" variant="secondary" aria-label={words.markReturnedLabel(order.reference)} onClick={() => onReturn(order)}>
                {words.markReturned}
              </Button>
            </div>
          )}
        </td>
      </tr>
      {open && (
        <tr role="row" className={t.detail} id={detail}>
          <td role="cell" colSpan={7}>
            <div className={s.details}>
              <ul role="list" aria-label={words.itemsIn(order.reference)}>
                {order.lines.map((line) => (
                  <li key={line.productId}>
                    <span className={s.thumb}><GearThumb shape={line.shape} colors={line.colors} alt="" /></span>
                    <span>{l(line.productName)} × {line.quantity}</span>
                    <span>{f.money(line.dailyRate * line.quantity * order.days)}</span>
                  </li>
                ))}
              </ul>
              <div className={s.contact}>
                <p>{i18n.account.rentals.periodLine(f.period(order), f.days(order.days))}</p>
                <a href={`mailto:${order.customer.email}?subject=${encodeURIComponent(words.emailSubject(order.reference))}`}>{order.customer.email}</a>
                <a href={`tel:${order.customer.phone}`}>{order.customer.phone}</a>
              </div>
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  )
}

export default function Orders() {
  const query = useStaffOrders()
  const giveBack = useReturnOrder()
  const toast = useToast()
  const { t: i18n, l, lang } = useI18n()
  const words = i18n.staff.orders
  const [text, setText] = useState('')
  const [phase, setPhase] = useState<PhaseFilter>('all')
  const [sort, setSort] = useState<Sort>({ key: 'phase', dir: 'asc' })
  const [target, setTarget] = useState<StaffOrderView | null>(null)

  const all = query.data ?? []
  const today = localToday()
  const found = searchOrders(all, text)
  const rows = sortOrders(phase === 'all' ? found : found.filter((o) => o.phase === phase), sort, lang)
  const overdue = sortOrders(all.filter((o) => o.phase === 'overdue'), { key: 'end', dir: 'asc' }, lang)
  const dueToday = sortOrders(all.filter((o) => o.phase === 'active' && o.end === today), { key: 'customer', dir: 'asc' }, lang)

  const close = () => { setTarget(null); giveBack.reset() }
  const confirm = () => {
    if (!target) return
    giveBack.mutate(target.id, {
      onSuccess: () => {
        toast(words.returned(target.reference))
        close()
        document.getElementById('main')?.focus({ preventScroll: true })
      },
    })
  }
  const header = (key: SortKey, label: string, numeric?: boolean) =>
    <SortHeader column={key} label={label} sort={sort} onSort={setSort} numeric={numeric} />

  return (
    <div className="wrap page">
      <PageTitle title={words.title} />
      <StaffNav />
      {!query.data ? (
        query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          : <div className={s.loading} aria-busy="true"><Skeleton height={120} /><Skeleton height={320} /></div>
      ) : all.length === 0 ? (
        <EmptyState title={words.emptyTitle}>{words.emptyBody}</EmptyState>
      ) : (
        <>
          <div className={s.urgent}>
            <Urgent title={words.overdue} late empty={words.nothingLate} orders={overdue} onReturn={setTarget} />
            <Urgent title={words.dueToday} empty={words.nothingDue} orders={dueToday} onReturn={setTarget} />
          </div>
          <div className={s.toolbar}>
            <Input label={words.search} type="search" fieldClassName={s.search} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div className={s.filters} role="group" aria-label={words.filterLabel}>
            {(['all', ...PHASES] as PhaseFilter[]).map((p) => (
              <button key={p} type="button" className={s.filter} aria-pressed={phase === p} onClick={() => setPhase(p)}>
                {words.filter[p]}
                <span>{p === 'all' ? found.length : found.filter((o) => o.phase === p).length}</span>
              </button>
            ))}
          </div>
          <p className={s.count} role="status">{words.count(rows.length)}</p>
          {rows.length === 0 ? (
            <EmptyState title={words.noMatch} action={<Button variant="secondary" onClick={() => { setText(''); setPhase('all') }}>{words.showAll}</Button>} />
          ) : (
            <div className={t.box}>
              <table role="table" className={t.table} aria-label={words.title}>
                <thead role="rowgroup">
                  <tr role="row">
                    {header('reference', words.reference)}
                    {header('customer', words.customer)}
                    {header('start', words.starts)}
                    {header('end', words.dueBack)}
                    {header('total', words.total, true)}
                    {header('phase', words.status)}
                    <th role="columnheader" scope="col"><span className="sr-only">{i18n.staff.actions}</span></th>
                  </tr>
                </thead>
                <tbody role="rowgroup">{rows.map((o) => <Rows key={o.id} order={o} onReturn={setTarget} />)}</tbody>
              </table>
            </div>
          )}
        </>
      )}
      <ConfirmDialog open={target != null} title={words.confirmTitle} confirmLabel={words.markReturned} cancelLabel={words.notYet} tone="primary"
        busy={giveBack.isPending} error={giveBack.error} onConfirm={confirm} onClose={close}>
        {target && (
          <>
            <p>{words.confirmBody(target.reference, customerName(target))}</p>
            <ul>{target.lines.map((line) => <li key={line.productId}>{l(line.productName)} × {line.quantity}</li>)}</ul>
          </>
        )}
      </ConfirmDialog>
    </div>
  )
}
