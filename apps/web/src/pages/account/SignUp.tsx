import { parse, registerSchema, type RegisterInput } from '@anytimegear/core'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { useRegister } from '../../api/queries.ts'
import { safeNext } from '../../auth/next.ts'
import { useSession } from '../../auth/session.tsx'
import { Button } from '../../ui/Button.tsx'
import { Input } from '../../ui/Field.tsx'
import { AuthLayout } from './AuthLayout.tsx'
import s from './Auth.module.css'
import { check, fieldsOf, PasswordField, useFocusInvalid } from './form.tsx'
import { PASSWORD_RULES } from './password.ts'

const EMPTY: RegisterInput = { firstName: '', lastName: '', email: '', phone: '', password: '' }

export default function SignUp() {
  const { user } = useSession()
  const [params] = useSearchParams()
  const register = useRegister()
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const form = useFocusInvalid(errors)
  const next = params.get('next')

  if (user) return <Navigate replace to={safeNext(next, user.role === 'staff' ? '/staff' : '/')} />

  const set = (key: keyof RegisterInput, value: string) => {
    setValues((v) => ({ ...v, [key]: value }))
    setErrors(({ [key]: _, ...rest }) => rest)
  }
  const bind = (key: keyof RegisterInput) => ({
    name: key,
    value: values[key],
    error: errors[key],
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found = check(() => parse(registerSchema, values))
    setErrors(found)
    register.reset()
    if (!Object.keys(found).length) register.mutate(values, { onError: (e) => setErrors(fieldsOf(e)) })
  }

  return (
    <AuthLayout title="Create account" lede="You need one to reserve. There is nothing to pay until pickup.">
      <form ref={form} className={s.form} onSubmit={submit} noValidate>
        {register.error && !Object.keys(errors).length && <p className={s.error} role="alert">{register.error.message}</p>}
        <div className={s.pair}>
          <Input label="First name" autoComplete="given-name" {...bind('firstName')} />
          <Input label="Last name" autoComplete="family-name" {...bind('lastName')} />
        </div>
        <Input label="Email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} {...bind('email')} />
        <Input label="Phone" type="tel" autoComplete="tel" hint="We call only about your rental." {...bind('phone')} />
        <PasswordField value={values.password} onChange={(v) => set('password', v)} autoComplete="new-password" error={errors.password} />
        <ul className={s.rules} aria-label="Password requirements">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.met(values.password)
            return <li key={rule.label} data-met={met || undefined}>{rule.label}<span className="sr-only">{met ? ': done' : ': still needed'}</span></li>
          })}
        </ul>
        <Button type="submit" block loading={register.isPending}>Create account</Button>
      </form>
      <p className={s.switch}><Link to={{ pathname: '/sign-in', search: next ? `?next=${encodeURIComponent(next)}` : '' }}>Have an account? Sign in</Link></p>
    </AuthLayout>
  )
}
