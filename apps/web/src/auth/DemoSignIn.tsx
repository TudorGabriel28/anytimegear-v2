import { useNavigate, useSearchParams } from 'react-router'
import { useErrorText, useI18n } from '../i18n/index.tsx'
import { useLogin } from '../api/queries.ts'
import { Button } from '../ui/Button.tsx'
import { safeNext } from './next.ts'
import s from './DemoSignIn.module.css'

/** One-click demo accounts. Renders nothing in an HTTP production build. */
export function DemoSignIn() {
  const { t } = useI18n()
  const errorText = useErrorText()
  const login = useLogin()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  if (!(import.meta.env.VITE_API_MODE === 'local' || import.meta.env.DEV)) return null

  const go = (who: 'customer' | 'staff') =>
    login.mutate(
      { email: `${who}@demo.test`, password: 'Demo-pass1' },
      { onSuccess: () => navigate(safeNext(params.get('next'), who === 'staff' ? '/staff' : '/'), { replace: true }) },
    )

  return (
    <div className={s.demo}>
      <Button variant="secondary" onClick={() => go('customer')} loading={login.isPending && login.variables?.email.startsWith('customer')} disabled={login.isPending}>{t.shop.demo.asCustomer}</Button>
      <Button variant="secondary" onClick={() => go('staff')} loading={login.isPending && login.variables?.email.startsWith('staff')} disabled={login.isPending}>{t.shop.demo.asStaff}</Button>
      {login.error && <p role="alert">{errorText(login.error)}</p>}
    </div>
  )
}
