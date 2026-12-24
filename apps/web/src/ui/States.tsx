import type { CSSProperties, ReactNode } from 'react'
import { useErrorText, useI18n } from '../i18n/index.tsx'
import { Button } from './Button.tsx'
import { cx } from './cx.ts'
import s from './States.module.css'

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className={s.state}>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action && <div className={s.action}>{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry, title }: { error: unknown; onRetry?: () => void; title?: string }) {
  const { t } = useI18n()
  const errorText = useErrorText()
  return (
    <div className={cx(s.state, s.error)} role="alert">
      <h2>{title ?? t.common.didNotLoad}</h2>
      <p>{errorText(error)}</p>
      {onRetry && <div className={s.action}><Button onClick={onRetry}>{t.common.retry}</Button></div>}
    </div>
  )
}

export function Skeleton({ width, height = 20, className }: { width?: CSSProperties['width']; height?: CSSProperties['height']; className?: string }) {
  return <span className={cx(s.skeleton, className)} style={{ width, height }} aria-hidden="true" />
}
