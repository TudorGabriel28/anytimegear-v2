import { GearError, type MessageRef } from '@anytimegear/core'
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n/index.tsx'
import { cx } from '../../ui/cx.ts'
import { Field } from '../../ui/Field.tsx'
import f from '../../ui/Field.module.css'
import s from './Auth.module.css'

export const fieldsOf = (error: unknown): Record<string, MessageRef> =>
  error instanceof GearError ? (error.fields ?? {}) : {}

/** Words an error in the current language. State keeps the error itself, so it follows the language switch. */
export function useErrorText() {
  const { m } = useI18n()
  return (error: unknown) => m(error instanceof GearError ? error.ref : { key: 'generic' })
}

/** Runs a schema check and returns its per-field messages ({} when it passes). */
export function check(run: () => unknown): Record<string, MessageRef> {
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
  const words = useI18n().t.account.password
  return (
    <Field label={words.label} error={error}>
      {(a) => (
        <div className={s.password}>
          <input {...a} className={cx(f.control)} type={shown ? 'text' : 'password'} name="password" value={value}
            autoComplete={autoComplete} autoCapitalize="none" spellCheck={false} onChange={(e) => onChange(e.target.value)} />
          <button type="button" className={s.show} aria-pressed={shown} aria-label={words.showLabel} onClick={() => setShown((v) => !v)}>
            {shown ? words.hide : words.show}
          </button>
        </div>
      )}
    </Field>
  )
}
