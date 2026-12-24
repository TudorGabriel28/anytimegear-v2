import { daysInclusive, type OrderPhase, type OrderView } from '@anytimegear/core'

export interface OrderGroups<T> { out: T[]; upcoming: T[]; past: T[] }

type Dated = Pick<OrderView, 'phase' | 'start' | 'end'>

/** Out now (overdue first, then soonest due), upcoming (soonest first), past (latest first). */
export function groupOrders<T extends Dated>(orders: readonly T[]): OrderGroups<T> {
  const out = orders
    .filter((o) => o.phase === 'active' || o.phase === 'overdue')
    .sort((a, b) => Number(b.phase === 'overdue') - Number(a.phase === 'overdue') || a.end.localeCompare(b.end))
  const upcoming = orders.filter((o) => o.phase === 'upcoming').sort((a, b) => a.start.localeCompare(b.start))
  const past = orders
    .filter((o) => o.phase === 'returned' || o.phase === 'cancelled')
    .sort((a, b) => b.end.localeCompare(a.end))
  return { out, upcoming, past }
}

export interface Timeline {
  /** Share of the bar taken by the booked period; the rest is time past the due date. */
  booked: number
  /** Share of the bar that has gone by. */
  elapsed: number
  /** Where today sits, or null when the rental is not out. */
  today: number | null
}

export function timeline({ phase, start, end }: Dated, today: string): Timeline {
  const days = daysInclusive(start, end)
  if (phase === 'overdue') {
    const total = Math.max(days, daysInclusive(start, today))
    return { booked: days / total, elapsed: 1, today: 1 }
  }
  if (phase === 'active') {
    // Today counts as half gone, so the marker sits in the middle of its day.
    const at = Math.min(1, Math.max(0, (daysInclusive(start, today) - 0.5) / days))
    return { booked: 1, elapsed: at, today: at }
  }
  return { booked: 1, elapsed: phase === 'returned' ? 1 : 0, today: null }
}

export const PHASE_LABEL: Record<OrderPhase, string> = {
  upcoming: 'Upcoming',
  active: 'Out now',
  overdue: 'Overdue',
  returned: 'Returned',
  cancelled: 'Cancelled',
}
