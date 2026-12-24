import { parse, registerSchema, type MessageRef, type RegisterInput } from '@anytimegear/core'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { useRegister } from '../../api/queries.ts'
import { safeNext } from '../../auth/next.ts'
import { useSession } from '../../auth/session.tsx'
import { useI18n } from '../../i18n/index.tsx'
import { Button } from '../../ui/Button.tsx'
import { Input } from '../../ui/Field.tsx'
import { AuthLayout } from './AuthLayout.tsx'
import s from './Auth.module.css'
import { check, fieldsOf, PasswordField, useErrorText, useFocusInvalid } from './form.tsx'
import { PASSWORD_RULES } from './password.ts'

const EMPTY: RegisterInput = { firstName: '', lastName: '', email: '', phone: '', password: '' }

export default function SignUp() {
  const { user } = useSession()
  const [params] = useSearchParams()
  const register = useRegister()
  const { t, m } = useI18n()
  const errorText = useErrorText()
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, MessageRef>>({})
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
    error: errors[key] && m(errors[key]),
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
    <AuthLayout title={t.account.signUp.title} lede={t.account.signUp.lede}>
      <form ref={form} className={s.form} onSubmit={submit} noValidate>
        {register.error && !Object.keys(errors).length && <p className={s.error} role="alert">{errorText(register.error)}</p>}
        <div className={s.pair}>
          <Input label={t.account.signUp.firstName} autoComplete="given-name" {...bind('firstName')} />
          <Input label={t.account.signUp.lastName} autoComplete="family-name" {...bind('lastName')} />
        </div>
        <Input label={t.account.email} type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} {...bind('email')} />
        <Input label={t.account.signUp.phone} type="tel" autoComplete="tel" hint={t.account.signUp.phoneHint} {...bind('phone')} />
        <PasswordField value={values.password} onChange={(v) => set('password', v)} autoComplete="new-password" error={errors.password && m(errors.password)} />
        <ul className={s.rules} aria-label={t.account.rules.label}>
          {PASSWORD_RULES.map((rule) => {
            const met = rule.met(values.password)
            const label = t.account.rules[rule.id]
            return (
              <li key={rule.id} data-met={met || undefined}>
                <span aria-hidden="true">{label}</span>
                <span className="sr-only">{met ? t.account.rules.done(label) : t.account.rules.needed(label)}</span>
              </li>
            )
          })}
        </ul>
        <Button type="submit" block loading={register.isPending}>{t.account.signUp.submit}</Button>
      </form>
      <p className={s.switch}><Link to={{ pathname: '/sign-in', search: next ? `?next=${encodeURIComponent(next)}` : '' }}>{t.account.signUp.toSignIn}</Link></p>
    </AuthLayout>
  )
}
