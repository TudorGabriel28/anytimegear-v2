import type { Period } from '@anytimegear/core'
import { useEffect, useId, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { useI18n } from '../i18n/index.tsx'
import { Calendar } from './Calendar.tsx'
import { cx } from './cx.ts'
import { periodDays } from './format.ts'
import { CalendarIcon } from './icons.tsx'
import s from './DateRangePicker.module.css'
import f from './Field.module.css'

export interface DateRangePickerProps {
  value: Period | null
  onChange: (value: Period | null) => void
  label?: string
  error?: string
  className?: string
  ref?: Ref<HTMLButtonElement>
}

export function DateRangePicker({ value, onChange, label, error, className, ref }: DateRangePickerProps) {
  // `f` is taken by the field styles here.
  const { t, f: fmt } = useI18n()
  const name = label ?? t.common.dates
  const [open, setOpen] = useState(false)
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)

  const close = () => { setOpen(false); trigger.current?.focus() }

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  // Keep the popover inside the viewport horizontally, and in view vertically.
  useLayoutEffect(() => {
    const el = pop.current
    if (!open || !el) return
    el.style.left = '0px'
    const box = el.getBoundingClientRect()
    const width = document.documentElement.clientWidth
    const shift = Math.min(0, width - 12 - box.right)
    el.style.left = `${Math.max(shift, 12 - box.left)}px`
    el.scrollIntoView({ block: 'nearest' })
  }, [open])

  return (
    <div
      className={cx(f.field, s.root, className)}
      ref={root}
      onKeyDown={(e) => { if (open && e.key === 'Escape') { e.stopPropagation(); close() } }}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
    >
      <span className={f.label} id={`${id}-label`}>{name}</span>
      <button
        type="button"
        id={id}
        ref={(el) => {
          trigger.current = el
          if (typeof ref === 'function') ref(el)
          else if (ref) ref.current = el
        }}
        className={cx(f.control, s.trigger)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}`}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={error ? true : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <CalendarIcon />
        <span className={value ? undefined : s.placeholder}>
          {value ? t.common.periodWithDays(fmt.period(value), fmt.days(periodDays(value))) : t.common.chooseDates}
        </span>
      </button>
      {error && <p className={f.error} id={`${id}-error`}>{error}</p>}
      {open && (
        <div className={cx(s.popover, 'on-paper')} ref={pop} role="dialog" aria-label={t.common.calendarFor(name)}>
          <Calendar value={value} onChange={(p) => { onChange(p); close() }} autoFocus />
          <div className={s.footer}>
            {value && <button type="button" onClick={() => { onChange(null); close() }}>{t.common.clearDates}</button>}
            <button type="button" onClick={close}>{t.common.close}</button>
          </div>
        </div>
      )}
    </div>
  )
}
