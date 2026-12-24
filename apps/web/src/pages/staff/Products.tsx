import type { Language, ProductView } from '@anytimegear/core'
import { useState } from 'react'
import { Link } from 'react-router'
import { useCategories, useDeleteProduct, useProducts } from '../../api/queries.ts'
import { GearThumb } from '../../gear3d/index.tsx'
import { useI18n } from '../../i18n/index.tsx'
import { Button, LinkButton } from '../../ui/Button.tsx'
import { Input, Select } from '../../ui/Field.tsx'
import { PageTitle } from '../../ui/PageTitle.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../ui/States.tsx'
import { useToast } from '../../ui/Toast.tsx'
import { ConfirmDialog } from '../account/ConfirmDialog.tsx'
import { matchesProduct } from './productSearch.ts'
import { SortHeader } from './SortHeader.tsx'
import s from './Staff.module.css'
import { StaffNav } from './StaffNav.tsx'
import t from './Table.module.css'

type Key = 'name' | 'category' | 'rate' | 'units'
const compare: Record<Key, (a: ProductView, b: ProductView, lang: Language) => number> = {
  name: (a, b, lang) => a.name[lang].localeCompare(b.name[lang], lang),
  category: (a, b, lang) =>
    a.category.name[lang].localeCompare(b.category.name[lang], lang) || a.subcategory.name[lang].localeCompare(b.subcategory.name[lang], lang),
  rate: (a, b) => a.dailyRate - b.dailyRate,
  units: (a, b) => a.capacity - b.capacity,
}

export default function Products() {
  const query = useProducts()
  const categories = useCategories()
  const remove = useDeleteProduct()
  const toast = useToast()
  const { t: i18n, f, l, lang } = useI18n()
  const words = i18n.staff.products
  const [text, setText] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState<{ key: Key; dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' })
  const [target, setTarget] = useState<ProductView | null>(null)

  const all = query.data?.items ?? []
  const rows = all
    .filter((p) => !category || p.category.id === category)
    .filter((p) => matchesProduct(p, text))
    .sort((a, b) => (sort.dir === 'asc' ? 1 : -1) * compare[sort.key](a, b, lang) || compare.name(a, b, lang))

  const close = () => { setTarget(null); remove.reset() }
  const confirm = () => {
    if (!target) return
    remove.mutate(target.id, {
      onSuccess: () => {
        toast(i18n.staff.deleted(l(target.name)))
        close()
        document.getElementById('main')?.focus({ preventScroll: true })
      },
    })
  }
  const header = (key: Key, label: string, numeric?: boolean) =>
    <SortHeader column={key} label={label} sort={sort} onSort={setSort} numeric={numeric} />

  return (
    <div className="wrap page">
      <PageTitle title={words.title} actions={<LinkButton to="/staff/products/new">{words.add}</LinkButton>} />
      <StaffNav />
      {!query.data ? (
        query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          : <div className={s.loading} aria-busy="true"><Skeleton height={48} /><Skeleton height={320} /></div>
      ) : all.length === 0 ? (
        <EmptyState title={words.emptyTitle} action={<LinkButton to="/staff/products/new">{words.add}</LinkButton>}>
          {words.emptyBody}
        </EmptyState>
      ) : (
        <>
          <div className={s.toolbar}>
            <Input label={words.search} type="search" fieldClassName={s.search} value={text} onChange={(e) => setText(e.target.value)} />
            <Select label={words.category} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">{words.allCategories}</option>
              {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{l(c.name)}</option>)}
            </Select>
          </div>
          <p className={s.count} role="status">{words.count(rows.length)}</p>
          {rows.length === 0 ? (
            <EmptyState title={words.noMatch} action={<Button variant="secondary" onClick={() => { setText(''); setCategory('') }}>{words.showAll}</Button>} />
          ) : (
            <div className={t.box}>
              <table role="table" className={t.table} aria-label={words.title}>
                <thead role="rowgroup">
                  <tr role="row">
                    {header('name', words.product)}
                    {header('category', words.category)}
                    {header('rate', words.perDay, true)}
                    {header('units', words.units, true)}
                    <th role="columnheader" scope="col"><span className="sr-only">{i18n.staff.actions}</span></th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {rows.map((p) => (
                    <tr role="row" key={p.id}>
                      <th role="rowheader" scope="row" className={t.main}>
                        <span className={s.product}>
                          <span className={s.thumb}><GearThumb shape={p.shape} colors={p.colors} alt="" /></span>
                          <span><Link to={`/gear/${p.slug}`}>{l(p.name)}</Link><span className={t.sub}>{p.brand}</span></span>
                        </span>
                      </th>
                      <td role="cell" data-label={words.category}><span>{l(p.category.name)}<span className={t.sub}>{l(p.subcategory.name)}</span></span></td>
                      <td role="cell" data-label={words.perDay} className={t.numeric}>{f.money(p.dailyRate)}</td>
                      <td role="cell" data-label={words.units} className={t.numeric}><span>{p.capacity}<span className={t.sub}>{words.freeToday(p.available)}</span></span></td>
                      <td role="cell">
                        <div className={t.actions}>
                          <LinkButton size="sm" variant="secondary" to={`/staff/products/${p.id}`} aria-label={words.editLabel(l(p.name))}>{words.edit}</LinkButton>
                          <Button size="sm" variant="secondary" aria-label={i18n.staff.deleteLabel(l(p.name))} onClick={() => setTarget(p)}>{i18n.staff.delete}</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      <ConfirmDialog open={target != null} title={words.deleteTitle} confirmLabel={words.deleteConfirm} cancelLabel={i18n.staff.keep}
        busy={remove.isPending} error={remove.error} onConfirm={confirm} onClose={close}>
        {target && <p>{words.deleteBody(l(target.name))}</p>}
      </ConfirmDialog>
    </div>
  )
}
