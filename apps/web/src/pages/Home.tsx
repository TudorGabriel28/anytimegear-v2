import type { CategoryTree, ProductView } from '@anytimegear/core'
import { useCallback, useMemo, type CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router'
import { useCategories, useProducts } from '../api/queries.ts'
import { useBag } from '../bag/bag.ts'
import { GearThumb, HallScene, type HallSceneItem } from '../gear3d/index.tsx'
import { carrySearch, withParams } from '../search/params.ts'
import { SearchBar, type SearchValues } from '../search/SearchBar.tsx'
import { LinkButton } from '../ui/Button.tsx'
import { lineVar } from '../ui/format.ts'
import { ArrowIcon } from '../ui/icons.tsx'
import { ProductCard } from '../ui/ProductCard.tsx'
import { ErrorState, Skeleton } from '../ui/States.tsx'
import { useDocumentTitle } from '../ui/useDocumentTitle.ts'
import s from './Home.module.css'

/** One court marking per line colour, so no two lanes are drawn alike. */
const MARKINGS: Record<CategoryTree['line'], string> = {
  yellow: 'M400 0v200M400 100m-64 0a64 64 0 1 0 128 0a64 64 0 1 0-128 0',
  sky: 'M560-10c-200 40-20 80-160 110s-40 80-150 110',
  blue: 'M-10 150q60-50 120 0t120 0t120 0t120 0t120 0t120 0',
  lime: 'M600 40H430a60 60 0 0 0 0 120h170M230 200l110-200',
  red: 'M400 100m-90 0a90 90 0 1 0 180 0a90 90 0 1 0-180 0M400-10v220',
}

const FAQ = [
  ['How long can I rent for?', 'Up to 60 days in one go. Both the first and the last day count, so Friday to Sunday is three days.'],
  ['When do I pay?', 'At pickup. Reserving online holds the gear for your dates and takes no payment.'],
  ['What if something gets damaged?', 'If gear comes back damaged or not at all, you may be charged up to its replacement value. The value is shown on every product page before you reserve.'],
  ['Can I cancel?', 'Yes, free of charge any time before the start day. Open My rentals and choose Cancel rental.'],
  ['What if I bring it back late?', 'Late gear stays booked out to you and can leave the next person without it. Return it as soon as you can; your rental shows as overdue until it is marked returned.'],
] as const

const STEPS = [
  ['Pick your dates', 'Search with the days you need and see how many of each item are free.'],
  ['Reserve gear', 'Put what you need in one bag for one set of dates, then reserve it.'],
  ['Pick up and return', 'Pay when you collect it on the start day. Bring it back by the end day.'],
] as const

function Hero({ categories, products }: { categories: CategoryTree[]; products: ProductView[] }) {
  const navigate = useNavigate()
  const bag = useBag()

  const items = useMemo<HallSceneItem[]>(() => categories.slice(0, 5).flatMap((c) => {
    const p = products.find((x) => x.category.id === c.id)
    return p ? [{ slug: c.slug, name: c.name, line: c.line, shape: p.shape, colors: p.colors }] : []
  }), [categories, products])
  const openCategory = useCallback((slug: string) => { void navigate(`/gear?category=${slug}`) }, [navigate])

  const search = ({ period, quantity, q }: SearchValues) => {
    const params = withParams(new URLSearchParams(carrySearch(period, quantity)), { q: q.trim() })
    void navigate({ pathname: '/gear', search: params.toString() })
  }

  return (
    <section className={`on-floor ${s.hero}`} aria-labelledby="hero-title">
      <HallScene className={s.scene} items={items} onSelect={openCategory} />
      <div className={`wrap ${s.heroInner}`}>
        <div className={s.heroText}>
          <h1 id="hero-title">Gear for the days you need it</h1>
          <p>Rent sports equipment by the day. Check what is free, reserve it here and pay when you pick it up.</p>
        </div>
        <SearchBar initial={{ period: bag.period, quantity: 1, q: '' }} onSearch={search} variant="floor" />
      </div>
    </section>
  )
}

function Lanes({ categories, products }: { categories: CategoryTree[]; products: ProductView[] }) {
  return (
    <section className={`on-floor ${s.lanes}`} aria-labelledby="lanes-title">
      <h2 id="lanes-title" className={`wrap ${s.lanesTitle}`}>Choose your ground</h2>
      <ul role="list">
        {categories.map((c) => {
          const sample = products.filter((p) => p.category.id === c.id).at(-1)
          return (
            <li key={c.id} className={s.lane} style={{ '--line': lineVar(c.line) } as CSSProperties}>
              <svg className={s.marking} viewBox="0 0 600 200" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
                <path d={MARKINGS[c.line]} />
              </svg>
              <div className={`wrap ${s.laneInner}`}>
                <div className={s.laneText}>
                  <h3><Link to={`/gear?category=${c.slug}`}>{c.name}<ArrowIcon /></Link></h3>
                  <ul role="list" className={s.subs}>
                    {c.subcategories.map((sub) => (
                      <li key={sub.id}><Link to={`/gear?category=${c.slug}&subcategory=${sub.slug}`}>{sub.name}</Link></li>
                    ))}
                  </ul>
                </div>
                <div className={s.laneThumb}>
                  {sample && <div className={s.thumb}><GearThumb shape={sample.shape} colors={sample.colors} alt="" /></div>}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default function Home() {
  useDocumentTitle()
  const categories = useCategories()
  const products = useProducts({ sort: 'popular' })
  const tree = categories.data ?? []
  const items = products.data?.items ?? []

  return (
    <>
      <Hero categories={tree} products={items} />
      {categories.error
        ? <div className="wrap page"><ErrorState error={categories.error} onRetry={() => void categories.refetch()} /></div>
        : <Lanes categories={tree} products={items} />}

      <section className={`wrap ${s.section}`} aria-labelledby="popular-title">
        <div className={s.sectionHead}>
          <h2 id="popular-title">Popular right now</h2>
          <LinkButton to="/gear" variant="secondary">See all gear</LinkButton>
        </div>
        {products.error
          ? <ErrorState error={products.error} onRetry={() => void products.refetch()} />
          : (
            <div className={s.grid}>
              {products.isPending
                ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} height={300} />)
                : items.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
      </section>

      <section className={s.how} aria-labelledby="how-title">
        <div className="wrap">
          <h2 id="how-title">How renting works</h2>
          <ol className={s.steps}>
            {STEPS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
          </ol>
        </div>
      </section>

      <section className={`wrap ${s.section} ${s.faq}`} aria-labelledby="faq-title">
        <h2 id="faq-title">Questions before you book</h2>
        <div>
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
