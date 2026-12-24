import type { ReactNode } from 'react'
import { useDocumentTitle } from '../../ui/useDocumentTitle.ts'
import s from './Auth.module.css'

/** A slice of hall floor: the key of one court, the circle and arcs of others. */
function Court() {
  return (
    <svg className={s.court} viewBox="0 0 600 760" preserveAspectRatio="xMidYMid slice" fill="none" strokeWidth="6" aria-hidden="true">
      <path d="M40 0V760M40 600H600" stroke="#F3F6F5" />
      <path d="M160 600V350h220v250" stroke="var(--line-yellow)" />
      <circle cx="270" cy="350" r="110" stroke="var(--line-yellow)" />
      <path d="M-60 600C-60 130 600 130 600 600" stroke="var(--line-red)" />
      <path d="M0 90h470v330H0" stroke="var(--line-blue)" />
      <path d="M600 40C330 120 310 520 600 700" stroke="var(--line-lime)" />
      <path d="M-20 720L620 180" stroke="var(--line-sky)" strokeDasharray="30 22" />
    </svg>
  )
}

export function AuthLayout({ title, lede, children }: { title: string; lede: ReactNode; children: ReactNode }) {
  useDocumentTitle(title)
  return (
    <div className={s.layout}>
      <div className={s.floor}><Court /></div>
      <div className={s.side}>
        <div className={s.column}>
          <h1>{title}</h1>
          <p className={s.lede}>{lede}</p>
          {children}
        </div>
      </div>
    </div>
  )
}
