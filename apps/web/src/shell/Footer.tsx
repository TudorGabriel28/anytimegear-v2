import { Link } from 'react-router'
import { useCategories } from '../api/queries.ts'
import { useI18n } from '../i18n/index.tsx'
import { lineVar } from '../ui/format.ts'
import s from './Footer.module.css'

export function Footer() {
  const { t, l } = useI18n()
  const categories = useCategories().data ?? []
  return (
    <footer className={`on-floor ${s.footer}`}>
      <svg className={s.court} viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" fill="none" strokeWidth="6" aria-hidden="true">
        <path stroke="var(--line-yellow)" d="M600 -10v340" />
        <circle stroke="var(--line-yellow)" cx="600" cy="160" r="96" />
        <path stroke="var(--line-red)" d="M-10 40h150a120 120 0 0 1 0 240H-10" />
        <path stroke="var(--line-sky)" d="M1210 40h-150a120 120 0 0 0 0 240h150" />
        <path stroke="var(--line-lime)" d="M-10 300h1220" />
        <path stroke="var(--line-blue)" d="M330 -10v80a70 70 0 0 0 140 0v-80" />
      </svg>
      <div className={`wrap ${s.inner}`}>
        <div className={s.brand}>
          <p className={s.wordmark}>AnytimeGear</p>
          <p>{t.shop.footer.blurb}</p>
        </div>
        <nav aria-label={t.shop.footer.gearNav}>
          <ul role="list">
            {categories.map((c) => (
              <li key={c.id}><Link to={`/gear?category=${c.slug}`}><span style={{ background: lineVar(c.line) }} aria-hidden="true" />{l(c.name)}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t.shop.footer.shopNav}>
          <ul role="list">
            <li><Link to="/gear">{t.common.allGear}</Link></li>
            <li><Link to="/bag">{t.shop.bag.title}</Link></li>
            <li><Link to="/rentals">{t.common.myRentals}</Link></li>
            <li><Link to="/about">{t.common.about}</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  )
}
