import type { ProductView } from '@anytimegear/core'
import { useState } from 'react'
import { Link } from 'react-router'
import { useCategories, useDeleteProduct, useProducts } from '../../api/queries.ts'
import { GearThumb } from '../../gear3d/index.tsx'
import { Button, LinkButton } from '../../ui/Button.tsx'
import { Input, Select } from '../../ui/Field.tsx'
import { formatMoney } from '../../ui/format.ts'
import { PageTitle } from '../../ui/PageTitle.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../ui/States.tsx'
import { useToast } from '../../ui/Toast.tsx'
import { ConfirmDialog } from '../account/ConfirmDialog.tsx'
import { SortHeader } from './SortHeader.tsx'
import s from './Staff.module.css'
import { StaffNav } from './StaffNav.tsx'
import t from './Table.module.css'

type Key = 'name' | 'category' | 'rate' | 'units'
const compare: Record<Key, (a: ProductView, b: ProductView) => number> = {
  name: (a, b) => a.name.localeCompare(b.name),
  category: (a, b) => a.category.name.localeCompare(b.category.name) || a.subcategory.name.localeCompare(b.subcategory.name),
  rate: (a, b) => a.dailyRate - b.dailyRate,
  units: (a, b) => a.capacity - b.capacity,
}

export default function Products() {
  const query = useProducts()
  const categories = useCategories()
  const remove = useDeleteProduct()
  const toast = useToast()
  const [text, setText] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState<{ key: Key; dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' })
  const [target, setTarget] = useState<ProductView | null>(null)

  const all = query.data?.items ?? []
  const terms = text.toLowerCase().split(/\s+/).filter(Boolean)
  const rows = all
    .filter((p) => !category || p.category.id === category)
    .filter((p) => terms.every((term) => `${p.name} ${p.brand} ${p.subcategory.name}`.toLowerCase().includes(term)))
    .sort((a, b) => (sort.dir === 'asc' ? 1 : -1) * compare[sort.key](a, b) || a.name.localeCompare(b.name))

  const close = () => { setTarget(null); remove.reset() }
  const confirm = () => {
    if (!target) return
    remove.mutate(target.id, {
      onSuccess: () => {
        toast(`${target.name} deleted.`)
        close()
        document.getElementById('main')?.focus({ preventScroll: true })
      },
    })
  }
  const header = (key: Key, label: string, numeric?: boolean) =>
    <SortHeader column={key} label={label} sort={sort} onSort={setSort} numeric={numeric} />

  return (
    <div className="wrap page">
      <PageTitle title="Products" actions={<LinkButton to="/staff/products/new">Add product</LinkButton>} />
      <StaffNav />
      {!query.data ? (
        query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          : <div className={s.loading} aria-busy="true"><Skeleton height={48} /><Skeleton height={320} /></div>
      ) : all.length === 0 ? (
        <EmptyState title="No products yet" action={<LinkButton to="/staff/products/new">Add product</LinkButton>}>
          Add the first item customers can rent.
        </EmptyState>
      ) : (
        <>
          <div className={s.toolbar}>
            <Input label="Search by name or brand" type="search" fieldClassName={s.search} value={text} onChange={(e) => setText(e.target.value)} />
            <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <p className={s.count} role="status">{rows.length === 1 ? '1 product' : `${rows.length} products`}</p>
          {rows.length === 0 ? (
            <EmptyState title="No products match" action={<Button variant="secondary" onClick={() => { setText(''); setCategory('') }}>Show all products</Button>} />
          ) : (
            <div className={t.box}>
              <table role="table" className={t.table} aria-label="Products">
                <thead role="rowgroup">
                  <tr role="row">
                    {header('name', 'Product')}
                    {header('category', 'Category')}
                    {header('rate', 'Per day', true)}
                    {header('units', 'Units', true)}
                    <th role="columnheader" scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {rows.map((p) => (
                    <tr role="row" key={p.id}>
                      <th role="rowheader" scope="row" className={t.main}>
                        <span className={s.product}>
                          <span className={s.thumb}><GearThumb shape={p.shape} colors={p.colors} alt="" /></span>
                          <span><Link to={`/gear/${p.slug}`}>{p.name}</Link><span className={t.sub}>{p.brand}</span></span>
                        </span>
                      </th>
                      <td role="cell" data-label="Category"><span>{p.category.name}<span className={t.sub}>{p.subcategory.name}</span></span></td>
                      <td role="cell" data-label="Per day" className={t.numeric}>{formatMoney(p.dailyRate)}</td>
                      <td role="cell" data-label="Units" className={t.numeric}><span>{p.capacity}<span className={t.sub}>{p.available} free today</span></span></td>
                      <td role="cell">
                        <div className={t.actions}>
                          <LinkButton size="sm" variant="secondary" to={`/staff/products/${p.id}`}>Edit<span className="sr-only"> {p.name}</span></LinkButton>
                          <Button size="sm" variant="secondary" onClick={() => setTarget(p)}>Delete<span className="sr-only"> {p.name}</span></Button>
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
      <ConfirmDialog open={target != null} title="Delete this product?" confirmLabel="Delete product" cancelLabel="Keep it"
        busy={remove.isPending} error={remove.error} onConfirm={confirm} onClose={close}>
        {target && <p>{target.name} leaves the shop for good. Past orders keep their record of it.</p>}
      </ConfirmDialog>
    </div>
  )
}
