import { GearError } from '@anytimegear/core'
import { useEffect, useRef, useState } from 'react'
import { cx } from '../../ui/cx.ts'
import { Field } from '../../ui/Field.tsx'
import f from '../../ui/Field.module.css'
import s from './Auth.module.css'

export const fieldsOf = (error: unknown): Record<string, string> =>
  error instanceof GearError ? (error.fields ?? {}) : {}

/** Runs a schema check and returns its per-field messages ({} when it passes). */
export function check(run: () => unknown): Record<string, string> {
  try {
    run()
    return {}
  } catch (error) {
    return fieldsOf(error)
  }
}

/** Moves focus to the first invalid control of the form each time `trigger` changes. */
export function useFocusInvalid(trigger: unknown) {
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (trigger) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [trigger])
  return form
}

export function PasswordField({ value, onChange, autoComplete, error }: {
  value: string; onChange: (value: string) => void; autoComplete: 'current-password' | 'new-password'; error?: string
}) {
  const [shown, setShown] = useState(false)
  return (
    <Field label="Password" error={error}>
      {(a) => (
        <div className={s.password}>
          <input {...a} className={cx(f.control)} type={shown ? 'text' : 'password'} name="password" value={value}
            autoComplete={autoComplete} autoCapitalize="none" spellCheck={false} onChange={(e) => onChange(e.target.value)} />
          <button type="button" className={s.show} aria-pressed={shown} aria-label="Show password" onClick={() => setShown((v) => !v)}>
            {shown ? 'Hide' : 'Show'}
          </button>
        </div>
      )}
    </Field>
  )
}
