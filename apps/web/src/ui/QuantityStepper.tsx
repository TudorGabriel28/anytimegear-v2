import { useId } from 'react'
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

export function QuantityStepper({ value, onChange, min = 1, max = 99, label = 'Quantity', hideLabel, disabled }: QuantityStepperProps) {
  const id = useId()
  return (
    <div className={f.field}>
      <span className={hideLabel ? 'sr-only' : f.label} id={id}>{label}</span>
      <div className={s.stepper} role="group" aria-labelledby={id}>
        <button type="button" onClick={() => onChange(Math.max(min, Math.min(max, value - 1)))} disabled={disabled || value <= min} aria-label="One fewer">
          <MinusIcon />
        </button>
        <output aria-live="polite">{value}</output>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={disabled || value >= max} aria-label="One more">
          <PlusIcon />
        </button>
      </div>
    </div>
  )
}
