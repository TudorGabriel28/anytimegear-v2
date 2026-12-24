import { MODEL_SHAPES, type CategoryTree, type ProductInput } from '@anytimegear/core'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useBlocker } from 'react-router'
import { GearStage, GearThumb } from '../../gear3d/index.tsx'
import { Button, LinkButton } from '../../ui/Button.tsx'
import { Field, Input, Select, Textarea } from '../../ui/Field.tsx'
import { ConfirmDialog } from '../account/ConfirmDialog.tsx'
import { fieldsOf, useFocusInvalid } from '../account/form.tsx'
import { readDraft, type ProductDraft, type SpecDraft } from './productDraft.ts'
import s from './ProductForm.module.css'

const SHAPE_LABEL = (shape: string) => shape.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase())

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
  const [draft, setDraft] = useState(initial)
  const [start] = useState(() => JSON.stringify(initial))
  const [errors, setErrors] = useState<Record<string, string>>({})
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

  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }))
    setErrors(({ [key]: _, ...rest }) => rest)
  }
  const bind = (key: 'name' | 'brand' | 'description' | 'dailyRate' | 'replacementValue' | 'capacity') => ({
    name: key,
    value: draft[key],
    error: errors[key],
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
  })
  const editSpecs = (specs: SpecDraft[]) => { set('specs', specs); setErrors((all) => Object.fromEntries(Object.entries(all).filter(([k]) => !k.startsWith('specs')))) }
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
        <Input label="Name" autoComplete="off" {...bind('name')} />
        <Input label="Brand" autoComplete="off" {...bind('brand')} />
        <Textarea label="Description" {...bind('description')} />
        <div className={s.triple}>
          <Input label="Daily rate, dollars" inputMode="decimal" autoComplete="off" {...bind('dailyRate')} />
          <Input label="Replacement value, dollars" inputMode="decimal" autoComplete="off" {...bind('replacementValue')} />
          <Input label="Units owned" inputMode="numeric" autoComplete="off" {...bind('capacity')} />
        </div>
        <Select label="Subcategory" value={draft.subcategoryId} error={errors.subcategoryId} onChange={(e) => set('subcategoryId', e.target.value)}>
          <option value="">Choose one</option>
          {categories.map((c) => (
            <optgroup key={c.id} label={c.name}>
              {c.subcategories.map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
            </optgroup>
          ))}
        </Select>

        <fieldset className={s.set}>
          <legend>Specs</legend>
          {draft.specs.length === 0 && <p className={s.note}>No specs yet. Add things like size, weight or capacity.</p>}
          {draft.specs.map((spec, i) => {
            const change = (part: Partial<SpecDraft>) => editSpecs(draft.specs.map((other) => (other.key === spec.key ? { ...other, ...part } : other)))
            return (
              <div key={spec.key} className={s.spec}>
                <Input label={`Label ${i + 1}`} value={spec.label} error={errors[`specs.${i}.label`]} onChange={(e) => change({ label: e.target.value })} />
                <Input label={`Value ${i + 1}`} value={spec.value} error={errors[`specs.${i}.value`]} onChange={(e) => change({ value: e.target.value })} />
                <button type="button" className={s.remove} onClick={() => editSpecs(draft.specs.filter((other) => other.key !== spec.key))}>
                  Remove<span className="sr-only"> spec {i + 1}</span>
                </button>
              </div>
            )
          })}
          {errors.specs && <p className={s.error}>{errors.specs}</p>}
          <Button size="sm" variant="secondary" disabled={draft.specs.length >= 20}
            onClick={() => editSpecs([...draft.specs, { key: nextKey.current++, label: '', value: '' }])}>Add spec</Button>
        </fieldset>
      </div>

      <div className={s.model}>
        <div className={`on-floor ${s.stage}`}>
          <GearStage shape={draft.shape} colors={colors} line={line} className={s.canvas} />
        </div>
        <div className={s.colors}>
          {(['Main colour', 'Accent colour'] as const).map((label, i) => (
            <Field key={label} label={label} error={errors[`colors.${i}`]}>
              {(a) => <input {...a} type="color" className={s.color} value={draft.colors[i as 0 | 1]} onChange={(e) => setColor(i as 0 | 1, e.target.value)} />}
            </Field>
          ))}
        </div>
        <fieldset className={s.set}>
          <legend>Model shape</legend>
          <div className={s.shapes}>
            {MODEL_SHAPES.map((shape) => (
              <label key={shape} className={s.shape}>
                <input type="radio" name="shape" value={shape} checked={draft.shape === shape} onChange={() => set('shape', shape)} />
                <span className={s.picture}><GearThumb shape={shape} colors={colors} alt="" /></span>
                <span>{SHAPE_LABEL(shape)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className={s.submit}>
        {(error || problems > 0) && (
          <p className={s.error} role="alert">{problems > 0 ? `Fix the ${problems === 1 ? 'marked field' : `${problems} marked fields`} to save.` : error?.message}</p>
        )}
        <Button type="submit" loading={busy}>{submitLabel}</Button>
        <LinkButton variant="secondary" to="/staff/products">Cancel</LinkButton>
      </div>

      <ConfirmDialog open={blocker.state === 'blocked'} title="Leave without saving?" confirmLabel="Leave and discard" cancelLabel="Stay here"
        onConfirm={() => blocker.proceed?.()} onClose={() => blocker.reset?.()}>
        <p>Your changes to this product are not saved yet.</p>
      </ConfirmDialog>
    </form>
  )
}
