import { daysInclusive, isDate, localToday, type Period } from '@anytimegear/core'
import { useSyncExternalStore } from 'react'

/** The bag lives only in this browser: one rental period for everything in it. */
export interface BagLine { productId: string; slug: string; quantity: number }
export interface Bag { period: Period | null; lines: BagLine[] }

const KEY = 'anytimegear.bag.v1'
const EMPTY: Bag = { period: null, lines: [] }

export function validPeriod(start: unknown, end: unknown): Period | null {
  if (typeof start !== 'string' || typeof end !== 'string' || !isDate(start) || !isDate(end)) return null
  if (start < localToday() || end < start || daysInclusive(start, end) > 60) return null
  return { start, end }
}

const isLine = (v: unknown): v is BagLine => {
  const l = v as Partial<BagLine> | null
  return typeof l?.productId === 'string' && typeof l.slug === 'string' && Number.isInteger(l.quantity) && l.quantity! > 0
}

function parse(raw: string | null): Bag {
  if (!raw) return EMPTY
  try {
    const data = JSON.parse(raw) as { period?: Partial<Period> | null; lines?: unknown }
    return {
      period: validPeriod(data.period?.start, data.period?.end),
      lines: Array.isArray(data.lines) ? data.lines.filter(isLine) : [],
    }
  } catch {
    return EMPTY
  }
}

const read = (): string | null => {
  try { return localStorage.getItem(KEY) } catch { return null }
}

let current = parse(read())
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

window.addEventListener('storage', (e) => {
  if (e.key === KEY || e.key === null) { current = parse(read()); emit() }
})

function update(change: (bag: Bag) => Bag) {
  current = change(current)
  try { localStorage.setItem(KEY, JSON.stringify(current)) } catch { /* private mode: the bag lasts for this visit */ }
  emit()
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}

export const bagActions = {
  setPeriod: (period: Period | null) => update((b) => ({ ...b, period })),
  /** Sets the quantity of a line, adding it if needed. */
  setLine: (line: BagLine) => update((b) => ({
    ...b,
    lines: b.lines.some((l) => l.productId === line.productId)
      ? b.lines.map((l) => (l.productId === line.productId ? line : l))
      : [...b.lines, line],
  })),
  remove: (productId: string) => update((b) => ({ ...b, lines: b.lines.filter((l) => l.productId !== productId) })),
  clear: () => update(() => EMPTY),
}

export const useBag = (): Bag => useSyncExternalStore(subscribe, () => current)
