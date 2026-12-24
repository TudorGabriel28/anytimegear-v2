import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { useI18n } from '../i18n/index.tsx'
import { cx } from './cx.ts'
import { CloseIcon } from './icons.tsx'
import s from './Toast.module.css'

export interface ToastOptions { tone?: 'info' | 'error'; action?: ReactNode }
interface Toast extends ToastOptions { id: number; message: string }
type ShowToast = (message: string, options?: ToastOptions) => void

const ToastContext = createContext<ShowToast | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t: text } = useI18n()
  const [toasts, setToasts] = useState<Toast[]>([])
  const next = useRef(0)
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), [])
  const show = useCallback<ShowToast>((message, options) => {
    const id = ++next.current
    setToasts((all) => [...all.slice(-2), { id, message, ...options }])
    window.setTimeout(() => dismiss(id), 7000)
  }, [dismiss])

  return (
    <ToastContext value={show}>
      {children}
      <div className={s.region} role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={cx(s.toast, t.tone === 'error' && s.error)}>
            <p>{t.message}</p>
            {t.action}
            <button type="button" className={s.close} onClick={() => dismiss(t.id)} aria-label={text.common.dismiss}><CloseIcon /></button>
          </div>
        ))}
      </div>
    </ToastContext>
  )
}

export function useToast(): ShowToast {
  const show = useContext(ToastContext)
  if (!show) throw new Error('useToast needs ToastProvider')
  return show
}
