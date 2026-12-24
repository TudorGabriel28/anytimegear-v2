import { useId, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cx } from './cx.ts'
import s from './Field.module.css'

interface FieldA11y { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }

export interface FieldProps {
  label: ReactNode
  hint?: ReactNode
  error?: string
  className?: string
  /** Render the control and spread the given props onto it. */
  children: (props: FieldA11y) => ReactNode
}

export function Field({ label, hint, error, className, children }: FieldProps) {
  const id = useId()
  const describedBy = cx(hint != null && `${id}-hint`, error != null && `${id}-error`)
  return (
    <div className={cx(s.field, className)}>
      <label className={s.label} htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': describedBy || undefined, 'aria-invalid': error ? true : undefined })}
      {hint != null && <p className={s.hint} id={`${id}-hint`}>{hint}</p>}
      {error != null && <p className={s.error} id={`${id}-error`}>{error}</p>}
    </div>
  )
}

interface Labelled { label: ReactNode; hint?: ReactNode; error?: string; fieldClassName?: string }

export type InputProps = InputHTMLAttributes<HTMLInputElement> & Labelled & { ref?: Ref<HTMLInputElement> }
export function Input({ label, hint, error, fieldClassName, className, ...rest }: InputProps) {
  return (
    <Field label={label} hint={hint} error={error} className={fieldClassName}>
      {(a) => <input className={cx(s.control, className)} {...rest} {...a} />}
    </Field>
  )
}

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & Labelled & { ref?: Ref<HTMLSelectElement> }
export function Select({ label, hint, error, fieldClassName, className, children, ...rest }: SelectProps) {
  return (
    <Field label={label} hint={hint} error={error} className={fieldClassName}>
      {(a) => <select className={cx(s.control, className)} {...rest} {...a}>{children}</select>}
    </Field>
  )
}

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & Labelled & { ref?: Ref<HTMLTextAreaElement> }
export function Textarea({ label, hint, error, fieldClassName, className, rows = 4, ...rest }: TextareaProps) {
  return (
    <Field label={label} hint={hint} error={error} className={fieldClassName}>
      {(a) => <textarea className={cx(s.control, className)} rows={rows} {...rest} {...a} />}
    </Field>
  )
}
