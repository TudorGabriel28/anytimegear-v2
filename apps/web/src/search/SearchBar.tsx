import type { Period } from '@anytimegear/core'
import { useEffect, useState, type FormEvent } from 'react'
import { useI18n } from '../i18n/index.tsx'
import { Button, type ButtonVariant } from '../ui/Button.tsx'
import { DateRangePicker } from '../ui/DateRangePicker.tsx'
import { Input } from '../ui/Field.tsx'
import { SearchIcon } from '../ui/icons.tsx'
import { QuantityStepper } from '../ui/QuantityStepper.tsx'
import s from './SearchBar.module.css'

export interface SearchValues { period: Period | null; quantity: number; q: string }

export function SearchBar({ initial, onSearch, variant = 'primary' }: { initial: SearchValues; onSearch: (values: SearchValues) => void; variant?: ButtonVariant }) {
  const { t } = useI18n()
  const [values, setValues] = useState(initial)
  const { period, quantity, q } = initial
  // Follow the URL when it changes underneath us (back button, chips, clear all).
  useEffect(() => setValues({ period, quantity, q }), [period?.start, period?.end, quantity, q])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSearch(values)
  }

  return (
    <form className={`${s.bar} on-paper`} onSubmit={submit} role="search">
      <DateRangePicker className={s.dates} value={values.period} onChange={(p) => setValues((v) => ({ ...v, period: p }))} />
      <div className={s.quantity}>
        <QuantityStepper value={values.quantity} onChange={(n) => setValues((v) => ({ ...v, quantity: n }))} />
      </div>
      <Input fieldClassName={s.text} label={t.shop.search.queryLabel} type="search" placeholder={t.shop.search.queryPlaceholder} value={values.q} onChange={(e) => setValues((v) => ({ ...v, q: e.target.value }))} />
      <Button type="submit" variant={variant} className={s.submit}><SearchIcon /> {t.shop.search.find}</Button>
    </form>
  )
}
