import type { CSSProperties, ReactNode } from 'react'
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

export function ErrorState({ error, onRetry, title = 'That did not load' }: { error: unknown; onRetry?: () => void; title?: string }) {
  return (
    <div className={cx(s.state, s.error)} role="alert">
      <h2>{title}</h2>
      <p>{error instanceof Error ? error.message : 'Something went wrong. Try again.'}</p>
      {onRetry && <div className={s.action}><Button onClick={onRetry}>Try again</Button></div>}
    </div>
  )
}

export function Skeleton({ width, height = 20, className }: { width?: CSSProperties['width']; height?: CSSProperties['height']; className?: string }) {
  return <span className={cx(s.skeleton, className)} style={{ width, height }} aria-hidden="true" />
}
