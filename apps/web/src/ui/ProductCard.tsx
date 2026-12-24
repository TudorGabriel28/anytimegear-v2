import type { Period, ProductView } from '@anytimegear/core'
import { Link } from 'react-router'
import { GearThumb } from '../gear3d/index.tsx'
import { formatDays, formatMoney, lineVar, periodDays } from './format.ts'
import s from './ProductCard.module.css'

export function ProductCard({ product, period, search = '', headingLevel = 3 }: { product: ProductView; period?: Period; search?: string; headingLevel?: 2 | 3 }) {
  const Heading = `h${headingLevel}` as const
  return (
    <article className={s.card} style={{ '--line': lineVar(product.category.line) } as React.CSSProperties}>
      <div className={s.media}>
        <div className={s.thumb}><GearThumb shape={product.shape} colors={product.colors} alt="" /></div>
      </div>
      <div className={s.body}>
        <p className={s.brand}>{product.brand}</p>
        <Heading className={s.name}>
          <Link to={{ pathname: `/gear/${product.slug}`, search }}>{product.name}</Link>
        </Heading>
        <p className={s.rate}><strong>{formatMoney(product.dailyRate)}</strong> per day</p>
        {period && (product.available > 0
          ? <p className={s.meta}>{formatMoney(product.dailyRate * periodDays(period))} for {formatDays(periodDays(period))} · {product.available} free</p>
          : <p className={s.none}>Not available for these dates</p>)}
      </div>
    </article>
  )
}
