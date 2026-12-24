import s from './Table.module.css'

export interface SortHeaderProps<K extends string> {
  label: string
  column: K
  sort: { key: K; dir: 'asc' | 'desc' }
  onSort: (sort: { key: K; dir: 'asc' | 'desc' }) => void
  numeric?: boolean
}

export function SortHeader<K extends string>({ label, column, sort, onSort, numeric }: SortHeaderProps<K>) {
  const active = sort.key === column
  return (
    <th role="columnheader" scope="col" className={numeric ? s.numeric : undefined}
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
      <button type="button" className={s.sort} onClick={() => onSort({ key: column, dir: active && sort.dir === 'asc' ? 'desc' : 'asc' })}>
        {label}
        <span aria-hidden="true">{active ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}</span>
      </button>
    </th>
  )
}
