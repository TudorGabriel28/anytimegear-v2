import { LANGUAGES, MODEL_SHAPES, type CategoryTree, type Localized, type ProductInput } from '@anytimegear/core'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useBlocker } from 'react-router'
import { GearStage, GearThumb } from '../../gear3d/index.tsx'
import { useI18n } from '../../i18n/index.tsx'
import { Button, LinkButton } from '../../ui/Button.tsx'
import { Field, Input, Select, Textarea } from '../../ui/Field.tsx'
import { ConfirmDialog } from '../account/ConfirmDialog.tsx'
import { fieldsOf, useErrorText, useFocusInvalid } from '../account/form.tsx'
import { canCopyEnglish, copyEnglish, readDraft, type DraftError, type ProductDraft, type SpecDraft } from './productDraft.ts'
import s from './ProductForm.module.css'

/** Colour inputs fire on every drag step; the 3D renders wait until it settles. */
function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), ms)
    return () => window.clearTimeout(timer)
  }, [value, ms])
  return settled
}

export interface ProductFormProps {
  initial: ProductDraft
  categories: CategoryTree[]
  submitLabel: string
  busy: boolean
  error: Error | null
  /** Resolves when saved; rejects to keep the form as it is. */
  save: (input: ProductInput) => Promise<unknown>
  onSaved: () => void
}

export function ProductForm({ initial, categories, submitLabel, busy, error, save, onSaved }: ProductFormProps) {
  const { t, m, l } = useI18n()
  const words = t.staff.form
  const errorText = useErrorText()
  const [draft, setDraft] = useState(initial)
  const [start] = useState(() => JSON.stringify(initial))
  const [errors, setErrors] = useState<Record<string, DraftError>>({})
  const form = useFocusInvalid(errors)
  const saved = useRef(false)
  const nextKey = useRef(initial.specs.length)
  const dirty = JSON.stringify(draft) !== start

  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    dirty && !saved.current && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const colors = useSettled(draft.colors.join(' '), 250).split(' ') as [string, string]
  const line = categories.find((c) => c.subcategories.some((sub) => sub.id === draft.subcategoryId))?.line ?? 'yellow'

  const clear = (...paths: string[]) => setErrors((all) => Object.fromEntries(Object.entries(all).filter(([path]) => !paths.includes(path))))
  const message = (path: string) => {
    const found = errors[path]
    return found && ('own' in found ? words[found.own] : m(found))
  }
  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }))
    clear(key)
  }
  const bind = (key: 'brand' | 'dailyRate' | 'replacementValue' | 'capacity') => ({
    name: key,
    value: draft[key],
    error: message(key),
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
  })
  /** The English and Romanian controls of one text, side by side when there is room. */
  const bilingual = (path: string, label: string, value: Localized, change: (next: Localized) => void, Control: typeof Input | typeof Textarea = Input) => (
    <div className={s.pair}>
      {LANGUAGES.map((language) => (
        <Control key={language} label={words.fieldIn[language](label)} lang={language} name={`${path}.${language}`} autoComplete="off"
          value={value[language]} error={message(`${path}.${language}`)}
          onChange={(e: { target: { value: string } }) => { change({ ...value, [language]: e.target.value }); clear(`${path}.${language}`) }} />
      ))}
    </div>
  )
  const editSpec = (key: number, part: Partial<SpecDraft>) =>
    setDraft((d) => ({ ...d, specs: d.specs.map((spec) => (spec.key === key ? { ...spec, ...part } : spec)) }))
  /** Adding or removing a row renumbers the paths, so row errors are dropped. */
  const setSpecs = (specs: SpecDraft[]) => {
    setDraft((d) => ({ ...d, specs }))
    setErrors((all) => Object.fromEntries(Object.entries(all).filter(([path]) => !path.startsWith('specs'))))
  }
  const fill = () => {
    setDraft(copyEnglish)
    setErrors((all) => Object.fromEntries(Object.entries(all).filter(([path]) => !path.endsWith('.ro'))))
  }
  const setColor = (i: 0 | 1, value: string) => set('colors', i === 0 ? [value, draft.colors[1]] : [draft.colors[0], value])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const { input, errors: found } = readDraft(draft)
    setErrors(found)
    if (Object.keys(found).length) return
    saved.current = true
    try {
      await save(input)
    } catch (failure) {
      saved.current = false
      setErrors(fieldsOf(failure))
      return
    }
    onSaved()
  }
  const problems = Object.keys(errors).length

  return (
    <form ref={form} className={s.layout} onSubmit={(e) => void submit(e)} noValidate>
      <div className={s.fields}>
        {bilingual('name', words.name, draft.name, (name) => setDraft((d) => ({ ...d, name })))}
        <Input label={words.brand} autoComplete="off" {...bind('brand')} />
        {bilingual('description', words.description, draft.description, (description) => setDraft((d) => ({ ...d, description })), Textarea)}
        {canCopyEnglish(draft) && <Button size="sm" variant="secondary" className={s.copy} onClick={fill}>{words.copyEnglish}</Button>}
        <div className={s.triple}>
          <Input label={words.dailyRate} inputMode="decimal" autoComplete="off" {...bind('dailyRate')} />
          <Input label={words.replacementValue} inputMode="decimal" autoComplete="off" {...bind('replacementValue')} />
          <Input label={words.unitsOwned} inputMode="numeric" autoComplete="off" {...bind('capacity')} />
        </div>
        <Select label={words.subcategory} value={draft.subcategoryId} error={message('subcategoryId')} onChange={(e) => set('subcategoryId', e.target.value)}>
          <option value="">{words.chooseOne}</option>
          {categories.map((c) => (
            <optgroup key={c.id} label={l(c.name)}>
              {c.subcategories.map((sub) => <option key={sub.id} value={sub.id}>{l(sub.name)}</option>)}
            </optgroup>
          ))}
        </Select>

        <fieldset className={s.set}>
          <legend>{words.specs}</legend>
          {draft.specs.length === 0 && <p className={s.note}>{words.noSpecs}</p>}
          {draft.specs.map((spec, i) => (
            <div key={spec.key} className={s.spec}>
              {bilingual(`specs.${i}.label`, words.specLabel(i + 1), spec.label, (label) => editSpec(spec.key, { label }))}
              {bilingual(`specs.${i}.value`, words.specValue(i + 1), spec.value, (value) => editSpec(spec.key, { value }))}
              <button type="button" className={s.remove} aria-label={words.removeSpec(i + 1)}
                onClick={() => setSpecs(draft.specs.filter((other) => other.key !== spec.key))}>
                {words.remove}
              </button>
            </div>
          ))}
          {errors.specs && <p className={s.error}>{message('specs')}</p>}
          <Button size="sm" variant="secondary" disabled={draft.specs.length >= 20}
            onClick={() => setSpecs([...draft.specs, { key: nextKey.current++, label: { en: '', ro: '' }, value: { en: '', ro: '' } }])}>{words.addSpec}</Button>
        </fieldset>
      </div>

      <div className={s.model}>
        <div className={`on-floor ${s.stage}`}>
          <GearStage shape={draft.shape} colors={colors} line={line} className={s.canvas} />
        </div>
        <div className={s.colors}>
          {[words.mainColour, words.accentColour].map((label, i) => (
            <Field key={i} label={label} error={message(`colors.${i}`)}>
              {(a) => <input {...a} type="color" className={s.color} value={draft.colors[i as 0 | 1]} onChange={(e) => setColor(i as 0 | 1, e.target.value)} />}
            </Field>
          ))}
        </div>
        <fieldset className={s.set}>
          <legend>{words.shape}</legend>
          <div className={s.shapes}>
            {MODEL_SHAPES.map((shape) => (
              <label key={shape} className={s.shape}>
                <input type="radio" name="shape" value={shape} checked={draft.shape === shape} onChange={() => set('shape', shape)} />
                <span className={s.picture}><GearThumb shape={shape} colors={colors} alt="" /></span>
                <span>{words.shapes[shape]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className={s.submit}>
        {(error || problems > 0) && (
          <p className={s.error} role="alert">{problems > 0 ? words.fix(problems) : errorText(error)}</p>
        )}
        <Button type="submit" loading={busy}>{submitLabel}</Button>
        <LinkButton variant="secondary" to="/staff/products">{words.cancel}</LinkButton>
      </div>

      <ConfirmDialog open={blocker.state === 'blocked'} title={words.leaveTitle} confirmLabel={words.leaveConfirm} cancelLabel={words.stay}
        onConfirm={() => blocker.proceed?.()} onClose={() => blocker.reset?.()}>
        <p>{words.leaveBody}</p>
      </ConfirmDialog>
    </form>
  )
}
