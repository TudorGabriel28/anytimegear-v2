import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useI18n } from '../i18n/index.tsx'
import { cx } from './cx.ts'
import { CloseIcon } from './icons.tsx'
import s from './Dialog.module.css'

export interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  /** `sheet` fills small screens; used for menus and filters. */
  variant?: 'modal' | 'sheet'
}

export function Dialog({ open, onClose, title, children, footer, variant = 'modal' }: DialogProps) {
  const { t } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={cx(s.dialog, variant === 'sheet' && s.sheet)}
      aria-labelledby={id}
      onClose={() => { if (open) onClose() }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      {open && (
        <div className={s.inner}>
          <header className={s.header}>
            <h2 id={id}>{title}</h2>
            <button type="button" className={s.close} onClick={onClose} aria-label={t.common.close}><CloseIcon /></button>
          </header>
          <div className={s.body}>{children}</div>
          {footer && <footer className={s.footer}>{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}
