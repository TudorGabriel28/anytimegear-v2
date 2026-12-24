import { useI18n } from '../i18n/index.tsx'
import { LinkButton } from '../ui/Button.tsx'
import { useDocumentTitle } from '../ui/useDocumentTitle.ts'
import s from './About.module.css'

export default function About() {
  const { t } = useI18n()
  const words = t.shop.about
  useDocumentTitle(t.common.about)
  return (
    <>
      <header className={`on-floor ${s.head}`}>
        <svg className={s.court} viewBox="0 0 600 400" preserveAspectRatio="xMaxYMid slice" fill="none" strokeWidth="6" aria-hidden="true">
          <circle cx="430" cy="200" r="110" stroke="var(--line-yellow)" />
          <path d="M430-10v420" stroke="var(--line-yellow)" />
          <path d="M610 60H500a140 140 0 0 0 0 280h110" stroke="var(--line-sky)" />
          <path d="M250 410c40-120 180-60 360-200" stroke="var(--line-red)" />
        </svg>
        <div className={`wrap ${s.headInner}`}>
          <h1>{words.title}</h1>
          <p>{words.lede}</p>
        </div>
      </header>

      <div className={`wrap ${s.body}`}>
        <section aria-labelledby="what">
          <h2 id="what">{words.whatTitle}</h2>
          <p>{words.whatBody}</p>
        </section>
        <section aria-labelledby="fair">
          <h2 id="fair">{words.expectTitle}</h2>
          <ul>
            {words.expect.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        </section>
        <section aria-labelledby="ask">
          <h2 id="ask">{words.askTitle}</h2>
          <p>{words.askBody}</p>
        </section>
        <div><LinkButton to="/gear">{t.common.browseGear}</LinkButton></div>
      </div>
    </>
  )
}
