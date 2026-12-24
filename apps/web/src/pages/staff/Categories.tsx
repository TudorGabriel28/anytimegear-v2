import {
  categoryInputSchema, LANGUAGES, LINE_COLORS, parse, subcategoryInputSchema,
  type CategoryTree, type LineColor, type Localized, type MessageRef, type Subcategory,
} from '@anytimegear/core'
import { useState, type FormEvent } from 'react'
import {
  useCategories, useCreateCategory, useCreateSubcategory, useDeleteCategory, useDeleteSubcategory, useProducts,
  useUpdateCategory, useUpdateSubcategory,
} from '../../api/queries.ts'
import { useI18n } from '../../i18n/index.tsx'
import { Button } from '../../ui/Button.tsx'
import { Input, Select } from '../../ui/Field.tsx'
import { lineVar } from '../../ui/format.ts'
import { PageTitle } from '../../ui/PageTitle.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../ui/States.tsx'
import { useToast } from '../../ui/Toast.tsx'
import { ConfirmDialog } from '../account/ConfirmDialog.tsx'
import { check, fieldsOf, useErrorText, useFocusInvalid } from '../account/form.tsx'
import s from './Categories.module.css'
import { StaffNav } from './StaffNav.tsx'

const EMPTY: Localized = { en: '', ro: '' }

/** One name in each shop language, grouped under what is being named. */
function NameFields({ legend, value, errors, autoFocus, onChange }: {
  legend: string; value: Localized; errors: Record<string, MessageRef>; autoFocus: boolean; onChange: (next: Localized, path: string) => void
}) {
  const { t, m } = useI18n()
  return (
    <fieldset className={s.names}>
      <legend>{legend}</legend>
      <div>
        {LANGUAGES.map((language, i) => {
          const path = `name.${language}`
          const error = errors[path]
          return (
            <Input key={language} label={t.staff.form.fieldIn[language](t.staff.form.name)} lang={language} name={path} autoFocus={autoFocus && i === 0}
              autoComplete="off" value={value[language]} error={error && m(error)}
              onChange={(e) => onChange({ ...value, [language]: e.target.value }, path)} />
          )
        })}
      </div>
    </fieldset>
  )
}

function LinePicker({ value, onChange, name }: { value: LineColor; onChange: (line: LineColor) => void; name: string }) {
  const words = useI18n().t.staff.categories
  return (
    <fieldset className={s.picker}>
      <legend>{words.lineColour}</legend>
      <div>
        {LINE_COLORS.map((line) => (
          <label key={line}>
            <input type="radio" name={name} checked={value === line} onChange={() => onChange(line)} />
            <span className={s.paint} style={{ background: lineVar(line) }} aria-hidden="true" />
            {words.colours[line]}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function CategoryForm({ category, onDone }: { category?: CategoryTree; onDone?: () => void }) {
  const create = useCreateCategory()
  const update = useUpdateCategory()
  const toast = useToast()
  const { t, l } = useI18n()
  const words = t.staff.categories
  const errorText = useErrorText()
  const [name, setName] = useState(category?.name ?? EMPTY)
  const [line, setLine] = useState<LineColor>(category?.line ?? 'yellow')
  const [errors, setErrors] = useState<Record<string, MessageRef>>({})
  const form = useFocusInvalid(errors)
  const busy = create.isPending || update.isPending
  const failure = create.error ?? update.error

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const input = { name, line }
    const found = check(() => parse(categoryInputSchema, input))
    setErrors(found)
    if (Object.keys(found).length) return
    try {
      if (category) await update.mutateAsync({ id: category.id, input })
      else await create.mutateAsync(input)
    } catch (error) {
      setErrors(fieldsOf(error))
      return
    }
    toast(category ? t.staff.saved(l(name)) : t.staff.added(l(name)))
    if (!category) { setName(EMPTY); setLine('yellow') }
    onDone?.()
  }

  return (
    <form ref={form} className={s.form} onSubmit={(e) => void submit(e)} noValidate>
      <NameFields legend={category ? words.categoryName : words.newCategoryName} value={name} errors={errors} autoFocus={!!category}
        onChange={(next, path) => { setName(next); setErrors(({ [path]: _, ...rest }) => rest) }} />
      <LinePicker value={line} onChange={setLine} name={`line-${category?.id ?? 'new'}`} />
      {failure && !Object.keys(errors).length && <p className={s.error} role="alert">{errorText(failure)}</p>}
      <div className={s.buttons}>
        <Button type="submit" size="sm" loading={busy}>{category ? words.saveCategory : words.addCategory}</Button>
        {category && <Button size="sm" variant="secondary" onClick={onDone}>{words.cancel}</Button>}
      </div>
    </form>
  )
}

function SubcategoryForm({ categoryId, categories, subcategory, onDone }: {
  categoryId: string; categories: CategoryTree[]; subcategory?: Subcategory; onDone?: () => void
}) {
  const create = useCreateSubcategory()
  const update = useUpdateSubcategory()
  const toast = useToast()
  const { t, l, m } = useI18n()
  const words = t.staff.categories
  const errorText = useErrorText()
  const [name, setName] = useState(subcategory?.name ?? EMPTY)
  const [parent, setParent] = useState(categoryId)
  const [errors, setErrors] = useState<Record<string, MessageRef>>({})
  const form = useFocusInvalid(errors)
  const failure = create.error ?? update.error
  const parentName = categories.find((c) => c.id === categoryId)?.name ?? EMPTY

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const input = { name, categoryId: parent }
    const found = check(() => parse(subcategoryInputSchema, input))
    setErrors(found)
    if (Object.keys(found).length) return
    try {
      if (subcategory) await update.mutateAsync({ id: subcategory.id, input })
      else await create.mutateAsync(input)
    } catch (error) {
      setErrors(fieldsOf(error))
      return
    }
    toast(subcategory ? t.staff.saved(l(name)) : t.staff.added(l(name)))
    if (!subcategory) setName(EMPTY)
    onDone?.()
  }

  return (
    <form ref={form} className={s.form} onSubmit={(e) => void submit(e)} noValidate>
      <NameFields legend={subcategory ? words.subcategoryName : words.newSubcategoryIn(l(parentName))} value={name} errors={errors} autoFocus={!!subcategory}
        onChange={(next, path) => { setName(next); setErrors(({ [path]: _, ...rest }) => rest) }} />
      {subcategory && (
        <Select label={words.parent} value={parent} error={errors.categoryId && m(errors.categoryId)} onChange={(e) => setParent(e.target.value)}>
          {categories.map((c) => <option key={c.id} value={c.id}>{l(c.name)}</option>)}
        </Select>
      )}
      {failure && !Object.keys(errors).length && <p className={s.error} role="alert">{errorText(failure)}</p>}
      <div className={s.buttons}>
        <Button type="submit" size="sm" variant="secondary" loading={create.isPending || update.isPending}>{subcategory ? words.save : words.addSubcategory}</Button>
        {subcategory && <Button size="sm" variant="secondary" onClick={onDone}>{words.cancel}</Button>}
      </div>
    </form>
  )
}

type Target = { kind: 'category' | 'subcategory'; id: string; name: Localized }

export default function Categories() {
  const query = useCategories()
  const products = useProducts()
  const removeCategory = useDeleteCategory()
  const removeSubcategory = useDeleteSubcategory()
  const toast = useToast()
  const { t, l } = useI18n()
  const words = t.staff.categories
  const [editing, setEditing] = useState<string | null>(null)
  const [target, setTarget] = useState<Target | null>(null)
  const removal = target?.kind === 'category' ? removeCategory : removeSubcategory
  const count = (subId: string) => products.data?.items.filter((p) => p.subcategory.id === subId).length

  const close = () => { setTarget(null); removeCategory.reset(); removeSubcategory.reset() }
  const confirm = () => {
    if (!target) return
    removal.mutate(target.id, {
      onSuccess: () => {
        toast(t.staff.deleted(l(target.name)))
        close()
        document.getElementById('main')?.focus({ preventScroll: true })
      },
    })
  }

  const tools = (kind: Target['kind'], id: string, name: Localized) => (
    <div className={s.tools}>
      <button type="button" aria-label={words.renameLabel(l(name))} onClick={() => setEditing(id)}>{words.rename}</button>
      <button type="button" aria-label={t.staff.deleteLabel(l(name))} onClick={() => setTarget({ kind, id, name })}>{t.staff.delete}</button>
    </div>
  )

  return (
    <div className="wrap page">
      <PageTitle title={words.title}>{words.lede}</PageTitle>
      <StaffNav />
      {!query.data ? (
        query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : <Skeleton height={320} />
      ) : (
        <>
          {query.data.length === 0 && <EmptyState title={words.emptyTitle}>{words.emptyBody}</EmptyState>}
          <ul role="list" className={s.list}>
            {query.data.map((c) => (
              <li key={c.id} style={{ borderTopColor: lineVar(c.line) }}>
                {editing === c.id ? <CategoryForm category={c} onDone={() => setEditing(null)} /> : (
                  <div className={s.head}>
                    <h2>{l(c.name)}</h2>
                    <span className={s.colour}>{words.lineNames[c.line]}</span>
                    {tools('category', c.id, c.name)}
                  </div>
                )}
                <ul role="list" className={s.subs}>
                  {c.subcategories.map((sub) => (
                    <li key={sub.id}>
                      {editing === sub.id
                        ? <SubcategoryForm categoryId={c.id} categories={query.data} subcategory={sub} onDone={() => setEditing(null)} />
                        : (
                          <div className={s.row}>
                            <span>{l(sub.name)}</span>
                            <span className={s.colour}>{products.data && t.staff.products.count(count(sub.id) ?? 0)}</span>
                            {tools('subcategory', sub.id, sub.name)}
                          </div>
                        )}
                    </li>
                  ))}
                </ul>
                <SubcategoryForm categoryId={c.id} categories={query.data} />
              </li>
            ))}
          </ul>
          <section className={s.add} aria-labelledby="add-category">
            <h2 id="add-category">{words.addHeading}</h2>
            <CategoryForm />
          </section>
        </>
      )}
      <ConfirmDialog open={target != null} title={target?.kind === 'subcategory' ? words.deleteSubcategoryTitle : words.deleteCategoryTitle} confirmLabel={t.staff.delete} cancelLabel={t.staff.keep}
        busy={removal.isPending} error={removal.error} onConfirm={confirm} onClose={close}>
        {target && <p>{words.deleteBody(l(target.name))}</p>}
      </ConfirmDialog>
    </div>
  )
}
