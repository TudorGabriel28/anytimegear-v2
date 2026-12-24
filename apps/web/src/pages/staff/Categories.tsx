import { categoryInputSchema, LINE_COLORS, parse, subcategoryInputSchema, type CategoryTree, type LineColor, type Subcategory } from '@anytimegear/core'
import { useState, type FormEvent } from 'react'
import {
  useCategories, useCreateCategory, useCreateSubcategory, useDeleteCategory, useDeleteSubcategory, useProducts,
  useUpdateCategory, useUpdateSubcategory,
} from '../../api/queries.ts'
import { Button } from '../../ui/Button.tsx'
import { Input, Select } from '../../ui/Field.tsx'
import { lineVar } from '../../ui/format.ts'
import { PageTitle } from '../../ui/PageTitle.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../ui/States.tsx'
import { useToast } from '../../ui/Toast.tsx'
import { ConfirmDialog } from '../account/ConfirmDialog.tsx'
import { check, fieldsOf, useFocusInvalid } from '../account/form.tsx'
import s from './Categories.module.css'
import { StaffNav } from './StaffNav.tsx'

const LINE_LABEL: Record<LineColor, string> = { yellow: 'Yellow', sky: 'Sky', blue: 'Blue', lime: 'Lime', red: 'Red' }

function LinePicker({ value, onChange, name }: { value: LineColor; onChange: (line: LineColor) => void; name: string }) {
  return (
    <fieldset className={s.picker}>
      <legend>Line colour</legend>
      <div>
        {LINE_COLORS.map((line) => (
          <label key={line}>
            <input type="radio" name={name} checked={value === line} onChange={() => onChange(line)} />
            <span className={s.paint} style={{ background: lineVar(line) }} aria-hidden="true" />
            {LINE_LABEL[line]}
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
  const [name, setName] = useState(category?.name ?? '')
  const [line, setLine] = useState<LineColor>(category?.line ?? 'yellow')
  const [errors, setErrors] = useState<Record<string, string>>({})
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
    toast(category ? `${name} saved.` : `${name} added.`)
    if (!category) { setName(''); setLine('yellow') }
    onDone?.()
  }

  return (
    <form ref={form} className={s.form} onSubmit={(e) => void submit(e)} noValidate>
      <Input label={category ? 'Category name' : 'New category name'} autoFocus={!!category} autoComplete="off" value={name} error={errors.name}
        fieldClassName={s.grow} onChange={(e) => { setName(e.target.value); setErrors({}) }} />
      <LinePicker value={line} onChange={setLine} name={`line-${category?.id ?? 'new'}`} />
      {failure && !errors.name && <p className={s.error} role="alert">{failure.message}</p>}
      <div className={s.buttons}>
        <Button type="submit" size="sm" loading={busy}>{category ? 'Save category' : 'Add category'}</Button>
        {category && <Button size="sm" variant="secondary" onClick={onDone}>Cancel</Button>}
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
  const [name, setName] = useState(subcategory?.name ?? '')
  const [parent, setParent] = useState(categoryId)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const form = useFocusInvalid(errors)
  const failure = create.error ?? update.error
  const parentName = categories.find((c) => c.id === categoryId)?.name ?? ''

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
    toast(subcategory ? `${name} saved.` : `${name} added.`)
    if (!subcategory) setName('')
    onDone?.()
  }

  return (
    <form ref={form} className={s.form} onSubmit={(e) => void submit(e)} noValidate>
      <Input label={subcategory ? 'Subcategory name' : `New subcategory in ${parentName}`} autoFocus={!!subcategory} autoComplete="off"
        fieldClassName={s.grow} value={name} error={errors.name} onChange={(e) => { setName(e.target.value); setErrors({}) }} />
      {subcategory && (
        <Select label="Category" value={parent} error={errors.categoryId} onChange={(e) => setParent(e.target.value)}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      )}
      {failure && !errors.name && <p className={s.error} role="alert">{failure.message}</p>}
      <div className={s.buttons}>
        <Button type="submit" size="sm" variant="secondary" loading={create.isPending || update.isPending}>{subcategory ? 'Save' : 'Add'}</Button>
        {subcategory && <Button size="sm" variant="secondary" onClick={onDone}>Cancel</Button>}
      </div>
    </form>
  )
}

type Target = { kind: 'category' | 'subcategory'; id: string; name: string }

export default function Categories() {
  const query = useCategories()
  const products = useProducts()
  const removeCategory = useDeleteCategory()
  const removeSubcategory = useDeleteSubcategory()
  const toast = useToast()
  const [editing, setEditing] = useState<string | null>(null)
  const [target, setTarget] = useState<Target | null>(null)
  const removal = target?.kind === 'category' ? removeCategory : removeSubcategory
  const count = (subId: string) => products.data?.items.filter((p) => p.subcategory.id === subId).length

  const close = () => { setTarget(null); removeCategory.reset(); removeSubcategory.reset() }
  const confirm = () => {
    if (!target) return
    removal.mutate(target.id, {
      onSuccess: () => {
        toast(`${target.name} deleted.`)
        close()
        document.getElementById('main')?.focus({ preventScroll: true })
      },
    })
  }

  const tools = (kind: Target['kind'], id: string, name: string) => (
    <div className={s.tools}>
      <button type="button" onClick={() => setEditing(id)}>Rename<span className="sr-only"> {name}</span></button>
      <button type="button" onClick={() => setTarget({ kind, id, name })}>Delete<span className="sr-only"> {name}</span></button>
    </div>
  )

  return (
    <div className="wrap page">
      <PageTitle title="Categories">Each category owns a line colour across the shop.</PageTitle>
      <StaffNav />
      {!query.data ? (
        query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : <Skeleton height={320} />
      ) : (
        <>
          {query.data.length === 0 && <EmptyState title="No categories yet">Add one below, then give it subcategories.</EmptyState>}
          <ul role="list" className={s.list}>
            {query.data.map((c) => (
              <li key={c.id} style={{ borderTopColor: lineVar(c.line) }}>
                {editing === c.id ? <CategoryForm category={c} onDone={() => setEditing(null)} /> : (
                  <div className={s.head}>
                    <h2>{c.name}</h2>
                    <span className={s.colour}>{LINE_LABEL[c.line]} line</span>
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
                            <span>{sub.name}</span>
                            <span className={s.colour}>{count(sub.id) === undefined ? '' : count(sub.id) === 1 ? '1 product' : `${count(sub.id)} products`}</span>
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
            <h2 id="add-category">Add a category</h2>
            <CategoryForm />
          </section>
        </>
      )}
      <ConfirmDialog open={target != null} title={`Delete this ${target?.kind ?? 'category'}?`} confirmLabel="Delete" cancelLabel="Keep it"
        busy={removal.isPending} error={removal.error} onConfirm={confirm} onClose={close}>
        {target && <p>{target.name} is removed from the shop. You cannot undo this.</p>}
      </ConfirmDialog>
    </div>
  )
}
