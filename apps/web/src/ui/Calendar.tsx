import { addDays, daysInclusive, localToday, type Period } from '@anytimegear/core'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useI18n } from '../i18n/index.tsx'
import { cx } from './cx.ts'
import { ChevronLeftIcon, ChevronRightIcon } from './icons.tsx'
import s from './Calendar.module.css'

export const MAX_RENTAL_DAYS = 60
export const MAX_DAYS_AHEAD = 365

export interface DayInfo { text: ReactNode; label: string; soldOut?: boolean }

const monthStart = (date: string) => `${date.slice(0, 7)}-01`
export const addMonths = (month: string, n: number): string => {
  const d = new Date(Date.parse(month))
  d.setUTCMonth(d.getUTCMonth() + n, 1)
  return d.toISOString().slice(0, 10)
}

export interface CalendarProps {
  value: Period | null
  onChange: (value: Period) => void
  /** First visible month (`YYYY-MM-01`); uncontrolled when omitted. */
  month?: string
  onMonthChange?: (month: string) => void
  dayInfo?: (date: string) => DayInfo | undefined
  autoFocus?: boolean
}

/** Two months side by side (one on narrow containers) with range selection and arrow-key movement. */
export function Calendar({ value, onChange, month: controlled, onMonthChange, dayInfo, autoFocus }: CalendarProps) {
  const { t, f } = useI18n()
  // 4 January 2027 is a Monday: the headings come from Intl, Monday first.
  const weekdays = Array.from({ length: 7 }, (_, i) => f.weekday(addDays('2027-01-04', i)))
  const today = localToday()
  const last = addDays(today, MAX_DAYS_AHEAD)
  const [own, setOwn] = useState(() => monthStart(value?.start ?? today))
  const month = controlled ?? own
  const [pending, setPending] = useState<string | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [cursor, setCursor] = useState(value?.start ?? today)
  const root = useRef<HTMLDivElement>(null)
  const moveFocus = useRef(autoFocus ?? false)

  const setMonth = (m: string) => { setOwn(m); onMonthChange?.(m) }
  const lastPickable = pending ? [addDays(pending, MAX_RENTAL_DAYS - 1), last].sort()[0]! : last
  const second = addMonths(month, 1)
  const inView = (d: string) => d >= month && d < addMonths(month, 2)
  const tabDate = inView(cursor) ? cursor : month < today ? today : month

  useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    root.current?.querySelector<HTMLButtonElement>(`[data-date="${tabDate}"]`)?.focus()
  })

  const pick = (date: string) => {
    if (pending && date >= pending && date <= lastPickable) {
      setPending(null)
      onChange({ start: pending, end: date })
    } else {
      setPending(date)
    }
    setCursor(date)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    let next: string
    if (step[e.key]) next = addDays(tabDate, step[e.key]!)
    else if (e.key === 'PageUp') next = addDays(tabDate, -28)
    else if (e.key === 'PageDown') next = addDays(tabDate, 28)
    else return
    e.preventDefault()
    if (next < today) next = today
    if (next > last) next = last
    setCursor(next)
    moveFocus.current = true
    if (next < month) setMonth(monthStart(next))
    else if (next >= addMonths(month, 2)) setMonth(addMonths(monthStart(next), -1))
  }

  const from = pending ?? value?.start
  const to = pending ? (hover && hover >= pending && hover <= lastPickable ? hover : pending) : value?.end

  const renderMonth = (first: string) => {
    const lead = (new Date(Date.parse(first)).getUTCDay() + 6) % 7
    const length = daysInclusive(first, addDays(addMonths(first, 1), -1))
    const cells: (string | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length }, (_, i) => addDays(first, i))]
    while (cells.length % 7) cells.push(null)
    return (
      <table className={s.month} role="grid">
        <caption>{f.month(first)}</caption>
        <thead>
          <tr>{weekdays.map((d, i) => <th key={i} scope="col">{d}</th>)}</tr>
        </thead>
        <tbody>
          {Array.from({ length: cells.length / 7 }, (_, w) => (
            <tr key={w}>
              {cells.slice(w * 7, w * 7 + 7).map((date, i) => {
                if (!date) return <td key={i} />
                const off = date < today || date > lastPickable && date > (pending ?? '') || date > last
                const info = date >= today ? dayInfo?.(date) : undefined
                const inRange = from != null && to != null && date >= from && date <= to
                return (
                  <td key={date} aria-selected={inRange}>
                    <button
                      type="button"
                      data-date={date}
                      className={cx(s.day, inRange && s.inRange, (date === from || date === to) && s.edge, info?.soldOut && s.soldOut, date === today && s.today)}
                      disabled={off}
                      tabIndex={date === tabDate ? 0 : -1}
                      aria-pressed={inRange}
                      aria-label={info ? `${f.dateLong(date)}, ${info.label}` : f.dateLong(date)}
                      onClick={() => pick(date)}
                      onPointerEnter={() => setHover(date)}
                      onFocus={() => setHover(date)}
                    >
                      <span>{Number(date.slice(8))}</span>
                      {info && <small>{info.text}</small>}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    )
  }

  return (
    <div className={s.calendar} ref={root}>
      <div className={s.nav}>
        <button type="button" onClick={() => setMonth(addMonths(month, -1))} disabled={month <= monthStart(today)} aria-label={t.common.previousMonth}><ChevronLeftIcon /></button>
        <p aria-live="polite">{pending ? t.common.pickLastDay : t.common.pickFirstDay}</p>
        <button type="button" onClick={() => setMonth(addMonths(month, 1))} disabled={second >= monthStart(last)} aria-label={t.common.nextMonth}><ChevronRightIcon /></button>
      </div>
      <div className={s.months} onKeyDown={onKeyDown}>
        {renderMonth(month)}
        {renderMonth(second)}
      </div>
    </div>
  )
}
