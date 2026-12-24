import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cx } from './cx.ts'
import s from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'floor'
export type ButtonSize = 'md' | 'sm'

interface Style { variant?: ButtonVariant; size?: ButtonSize; block?: boolean }

const classes = ({ variant = 'primary', size = 'md', block }: Style, extra?: string) =>
  cx(s.button, s[variant], size === 'sm' && s.sm, block && s.block, extra)

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, Style {
  loading?: boolean
  ref?: Ref<HTMLButtonElement>
  children: ReactNode
}

export function Button({ variant, size, block, loading, disabled, className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={classes({ variant, size, block }, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      <span className={s.label}>{children}</span>
      {loading && <span className={s.spinner} aria-hidden="true" />}
    </button>
  )
}

export function LinkButton({ variant, size, block, className, ...rest }: LinkProps & Style) {
  return <Link className={classes({ variant, size, block }, className)} {...rest} />
}
