import { localToday, type OrderPhase, type StaffOrderView } from '@anytimegear/core'
import { Fragment, useState } from 'react'
import { useReturnOrder, useStaffOrders } from '../../api/queries.ts'
import { GearThumb } from '../../gear3d/index.tsx'
import { Button } from '../../ui/Button.tsx'
import { cx } from '../../ui/cx.ts'
import { Input } from '../../ui/Field.tsx'
import { formatDate, formatDays, formatMoney, formatPeriod } from '../../ui/format.ts'
import { PageTitle } from '../../ui/PageTitle.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../ui/States.tsx'
import { useToast } from '../../ui/Toast.tsx'
import { ConfirmDialog } from '../account/ConfirmDialog.tsx'
import { PHASE_LABEL } from '../account/orders.ts'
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
  return (
    <section className={cx(late && orders.length > 0 && s.overdue)} aria-label={title}>
      <h2>{title} ({orders.length})</h2>
      {orders.length === 0 ? <p className={s.none}>{empty}</p> : (
        <ul role="list">
          {orders.map((o) => (
            <li key={o.id}>
              <p>
                <strong>{o.reference}, {customerName(o)}</strong>
                <span>{late ? `Due ${formatDate(o.end)}. ` : ''}{units(o)} {units(o) === 1 ? 'item' : 'items'}. <a href={`tel:${o.customer.phone}`}>{o.customer.phone}</a></span>
              </p>
              <Button size="sm" variant="secondary" onClick={() => onReturn(o)}>
                Mark returned<span className="sr-only"> {o.reference}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Rows({ order, onReturn }: { order: StaffOrderView; onReturn: (o: StaffOrderView) => void }) {
  const [open, setOpen] = useState(false)
  const detail = `lines-${order.id}`
  const late = order.phase === 'overdue' && t.lateRow
  return (
    <Fragment>
      <tr role="row" className={cx(late)}>
        <th role="rowheader" scope="row" className={t.main}>
          <button type="button" className={t.link} aria-expanded={open} aria-controls={open ? detail : undefined} onClick={() => setOpen((v) => !v)}>
            {order.reference}<span aria-hidden="true">{open ? '−' : '+'}</span><span className="sr-only">, show items and contact</span>
          </button>
        </th>
        <td role="cell" data-label="Customer"><span>{customerName(order)}<span className={t.sub}>{order.customer.email}</span></span></td>
        <td role="cell" data-label="Starts">{formatDate(order.start)}</td>
        <td role="cell" data-label="Due back">{formatDate(order.end)}</td>
        <td role="cell" data-label="Total" className={t.numeric}>{formatMoney(order.total)}</td>
        <td role="cell" data-label="Status"><span className={cx(s.phase, s[`p-${order.phase}`])}>{PHASE_LABEL[order.phase]}</span></td>
        <td role="cell">
          {canReturn(order) && (
            <div className={t.actions}>
              <Button size="sm" variant="secondary" onClick={() => onReturn(order)}>
                Mark returned<span className="sr-only"> {order.reference}</span>
              </Button>
            </div>
          )}
        </td>
      </tr>
      {open && (
        <tr role="row" className={t.detail} id={detail}>
          <td role="cell" colSpan={7}>
            <div className={s.details}>
              <ul role="list" aria-label={`Items in ${order.reference}`}>
                {order.lines.map((line) => (
                  <li key={line.productId}>
                    <span className={s.thumb}><GearThumb shape={line.shape} colors={line.colors} alt="" /></span>
                    <span>{line.productName} × {line.quantity}</span>
                    <span>{formatMoney(line.dailyRate * line.quantity * order.days)}</span>
                  </li>
                ))}
              </ul>
              <div className={s.contact}>
                <p>{formatPeriod(order)}, {formatDays(order.days)}</p>
                <a href={`mailto:${order.customer.email}?subject=Rental ${order.reference}`}>{order.customer.email}</a>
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
  const [text, setText] = useState('')
  const [phase, setPhase] = useState<PhaseFilter>('all')
  const [sort, setSort] = useState<Sort>({ key: 'phase', dir: 'asc' })
  const [target, setTarget] = useState<StaffOrderView | null>(null)

  const all = query.data ?? []
  const today = localToday()
  const found = searchOrders(all, text)
  const rows = sortOrders(phase === 'all' ? found : found.filter((o) => o.phase === phase), sort)
  const overdue = sortOrders(all.filter((o) => o.phase === 'overdue'), { key: 'end', dir: 'asc' })
  const dueToday = sortOrders(all.filter((o) => o.phase === 'active' && o.end === today), { key: 'customer', dir: 'asc' })

  const close = () => { setTarget(null); giveBack.reset() }
  const confirm = () => {
    if (!target) return
    giveBack.mutate(target.id, {
      onSuccess: () => {
        toast(`${target.reference} marked returned.`)
        close()
        document.getElementById('main')?.focus({ preventScroll: true })
      },
    })
  }
  const header = (key: SortKey, label: string, numeric?: boolean) =>
    <SortHeader column={key} label={label} sort={sort} onSort={setSort} numeric={numeric} />

  return (
    <div className="wrap page">
      <PageTitle title="Orders" />
      <StaffNav />
      {!query.data ? (
        query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          : <div className={s.loading} aria-busy="true"><Skeleton height={120} /><Skeleton height={320} /></div>
      ) : all.length === 0 ? (
        <EmptyState title="No orders yet">Reservations appear here as soon as customers make them.</EmptyState>
      ) : (
        <>
          <div className={s.urgent}>
            <Urgent title="Overdue" late empty="Nothing is late." orders={overdue} onReturn={setTarget} />
            <Urgent title="Due back today" empty="Nothing more is due today." orders={dueToday} onReturn={setTarget} />
          </div>
          <div className={s.toolbar}>
            <Input label="Search by reference or customer" type="search" fieldClassName={s.search} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div className={s.filters} role="group" aria-label="Filter by status">
            {(['all', ...PHASES] as PhaseFilter[]).map((p) => (
              <button key={p} type="button" className={s.filter} aria-pressed={phase === p} onClick={() => setPhase(p)}>
                {p === 'all' ? 'All' : PHASE_LABEL[p]}
                <span>{p === 'all' ? found.length : found.filter((o) => o.phase === p).length}</span>
              </button>
            ))}
          </div>
          <p className={s.count} role="status">{rows.length === 1 ? '1 order' : `${rows.length} orders`}</p>
          {rows.length === 0 ? (
            <EmptyState title="No orders match" action={<Button variant="secondary" onClick={() => { setText(''); setPhase('all') }}>Show all orders</Button>} />
          ) : (
            <div className={t.box}>
              <table role="table" className={t.table} aria-label="Orders">
                <thead role="rowgroup">
                  <tr role="row">
                    {header('reference', 'Reference')}
                    {header('customer', 'Customer')}
                    {header('start', 'Starts')}
                    {header('end', 'Due back')}
                    {header('total', 'Total', true)}
                    {header('phase', 'Status')}
                    <th role="columnheader" scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody role="rowgroup">{rows.map((o) => <Rows key={o.id} order={o} onReturn={setTarget} />)}</tbody>
              </table>
            </div>
          )}
        </>
      )}
      <ConfirmDialog open={target != null} title="Mark as returned?" confirmLabel="Mark returned" cancelLabel="Not yet" tone="primary"
        busy={giveBack.isPending} error={giveBack.error} onConfirm={confirm} onClose={close}>
        {target && (
          <>
            <p>Check everything in {target.reference} from {customerName(target)} is back:</p>
            <ul>{target.lines.map((l) => <li key={l.productId}>{l.productName} × {l.quantity}</li>)}</ul>
          </>
        )}
      </ConfirmDialog>
    </div>
  )
}
