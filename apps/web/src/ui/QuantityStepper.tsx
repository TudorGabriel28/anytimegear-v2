import { useId } from 'react'
import { useI18n } from '../i18n/index.tsx'
import { MinusIcon, PlusIcon } from './icons.tsx'
import s from './QuantityStepper.module.css'
import f from './Field.module.css'

export interface QuantityStepperProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  label?: string
  hideLabel?: boolean
  disabled?: boolean
}

export function QuantityStepper({ value, onChange, min = 1, max = 99, label, hideLabel, disabled }: QuantityStepperProps) {
  const { t } = useI18n()
  const id = useId()
  return (
    <div className={f.field}>
      <span className={hideLabel ? 'sr-only' : f.label} id={id}>{label ?? t.common.quantity}</span>
      <div className={s.stepper} role="group" aria-labelledby={id}>
        <button type="button" onClick={() => onChange(Math.max(min, Math.min(max, value - 1)))} disabled={disabled || value <= min} aria-label={t.common.oneFewer}>
          <MinusIcon />
        </button>
        <output aria-live="polite">{value}</output>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={disabled || value >= max} aria-label={t.common.oneMore}>
          <PlusIcon />
        </button>
      </div>
    </div>
  )
}
