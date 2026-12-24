import { fold, type Language, type OrderPhase, type StaffOrderView } from '@anytimegear/core'

export type SortKey = 'reference' | 'customer' | 'start' | 'end' | 'total' | 'phase'
export interface Sort { key: SortKey; dir: 'asc' | 'desc' }
export type PhaseFilter = OrderPhase | 'all'

export const customerName = ({ customer }: StaffOrderView) => `${customer.firstName} ${customer.lastName}`

export function searchOrders(orders: readonly StaffOrderView[], text: string): StaffOrderView[] {
  const terms = fold(text).split(/\s+/).filter(Boolean)
  return orders.filter((o) => {
    const haystack = fold(`${o.reference} ${customerName(o)} ${o.customer.email} ${o.customer.phone}`)
    return terms.every((t) => haystack.includes(t))
  })
}

const PHASE_RANK: Record<OrderPhase, number> = { overdue: 0, active: 1, upcoming: 2, returned: 3, cancelled: 4 }

const compare: Record<SortKey, (a: StaffOrderView, b: StaffOrderView, lang: Language) => number> = {
  reference: (a, b, lang) => a.reference.localeCompare(b.reference, lang),
  customer: (a, b, lang) => customerName(a).localeCompare(customerName(b), lang),
  start: (a, b) => a.start.localeCompare(b.start),
  end: (a, b) => a.end.localeCompare(b.end),
  total: (a, b) => a.total - b.total,
  phase: (a, b) => PHASE_RANK[a.phase] - PHASE_RANK[b.phase],
}

export function sortOrders(orders: readonly StaffOrderView[], { key, dir }: Sort, lang: Language): StaffOrderView[] {
  const sign = dir === 'asc' ? 1 : -1
  return [...orders].sort((a, b) => sign * compare[key](a, b, lang) || a.reference.localeCompare(b.reference))
}
