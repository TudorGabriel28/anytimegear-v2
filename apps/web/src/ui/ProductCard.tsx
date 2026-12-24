import type { Period, ProductView } from '@anytimegear/core'
import { Link } from 'react-router'
import { GearThumb } from '../gear3d/index.tsx'
import { useI18n } from '../i18n/index.tsx'
import { lineVar, periodDays } from './format.ts'
import s from './ProductCard.module.css'

export function ProductCard({ product, period, search = '', headingLevel = 3 }: { product: ProductView; period?: Period; search?: string; headingLevel?: 2 | 3 }) {
  const { t, f, l } = useI18n()
  const Heading = `h${headingLevel}` as const
  return (
    <article className={s.card} style={{ '--line': lineVar(product.category.line) } as React.CSSProperties}>
      <div className={s.media}>
        <div className={s.thumb}><GearThumb shape={product.shape} colors={product.colors} alt="" /></div>
      </div>
      <div className={s.body}>
        <p className={s.brand}>{product.brand}</p>
        <Heading className={s.name}>
          <Link to={{ pathname: `/gear/${product.slug}`, search }}>{l(product.name)}</Link>
        </Heading>
        <p className={s.rate}><strong>{f.money(product.dailyRate)}</strong> {t.common.perDay}</p>
        {period && (product.available > 0
          ? <p className={s.meta}>{t.shop.card.totalFor(f.money(product.dailyRate * periodDays(period)), f.days(periodDays(period)), product.available)}</p>
          : <p className={s.none}>{t.shop.card.unavailable}</p>)}
      </div>
    </article>
  )
}
