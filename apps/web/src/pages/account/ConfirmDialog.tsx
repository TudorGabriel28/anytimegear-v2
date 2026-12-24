import type { ReactNode } from 'react'
import { Button } from '../../ui/Button.tsx'
import { Dialog } from '../../ui/Dialog.tsx'
import s from './ConfirmDialog.module.css'
import { useErrorText } from './form.tsx'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  cancelLabel: string
  tone?: 'danger' | 'primary'
  busy?: boolean
  error?: Error | null
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel, tone = 'danger', busy, error, onConfirm, onClose }: ConfirmDialogProps) {
  const errorText = useErrorText()
  return (
    <Dialog open={open} onClose={onClose} title={title} footer={<>
      <Button variant="secondary" onClick={onClose}>{cancelLabel}</Button>
      <Button variant={tone} onClick={onConfirm} loading={busy}>{confirmLabel}</Button>
    </>}>
      <div className={s.body}>
        {children}
        {error && <p className={s.error} role="alert">{errorText(error)}</p>}
      </div>
    </Dialog>
  )
}
