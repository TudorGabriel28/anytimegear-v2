import { loginSchema, parse } from '@anytimegear/core'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { useLogin } from '../../api/queries.ts'
import { DemoSignIn } from '../../auth/DemoSignIn.tsx'
import { safeNext } from '../../auth/next.ts'
import { useSession } from '../../auth/session.tsx'
import { Button } from '../../ui/Button.tsx'
import { Input } from '../../ui/Field.tsx'
import { AuthLayout } from './AuthLayout.tsx'
import s from './Auth.module.css'
import { check, fieldsOf, PasswordField, useFocusInvalid } from './form.tsx'

export default function SignIn() {
  const { user } = useSession()
  const [params] = useSearchParams()
  const login = useLogin()
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const form = useFocusInvalid(errors)
  const next = params.get('next')

  if (user) return <Navigate replace to={safeNext(next, user.role === 'staff' ? '/staff' : '/')} />

  const set = (key: keyof typeof values) => (value: string) => {
    setValues((v) => ({ ...v, [key]: value }))
    setErrors(({ [key]: _, ...rest }) => rest)
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found = check(() => parse(loginSchema, values))
    setErrors(found)
    login.reset()
    if (!Object.keys(found).length) login.mutate(values, { onError: (e) => setErrors(fieldsOf(e)) })
  }

  return (
    <AuthLayout title="Sign in" lede="See your rentals and reserve the gear in your bag.">
      <form ref={form} className={s.form} onSubmit={submit} noValidate>
        {login.error && !Object.keys(errors).length && <p className={s.error} role="alert">{login.error.message}</p>}
        <Input label="Email" type="email" name="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false}
          value={values.email} onChange={(e) => set('email')(e.target.value)} error={errors.email} />
        <PasswordField value={values.password} onChange={set('password')} autoComplete="current-password" error={errors.password} />
        <Button type="submit" block loading={login.isPending}>Sign in</Button>
      </form>
      <p className={s.switch}><Link to={{ pathname: '/sign-up', search: next ? `?next=${encodeURIComponent(next)}` : '' }}>New here? Create an account</Link></p>
      <div className={s.demo}><DemoSignIn /></div>
    </AuthLayout>
  )
}
