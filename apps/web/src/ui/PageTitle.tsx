import type { ReactNode } from 'react'
import s from './PageTitle.module.css'
import { useDocumentTitle } from './useDocumentTitle.ts'

/** The page h1; also sets the document title. */
export function PageTitle({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  useDocumentTitle(title)
  return (
    <header className={s.header}>
      <div className={s.text}>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {actions && <div className={s.actions}>{actions}</div>}
    </header>
  )
}
