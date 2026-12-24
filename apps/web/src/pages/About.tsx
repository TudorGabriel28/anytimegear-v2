import { LinkButton } from '../ui/Button.tsx'
import { useDocumentTitle } from '../ui/useDocumentTitle.ts'
import s from './About.module.css'

export default function About() {
  useDocumentTitle('About')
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
          <h1>Borrow it, use it, bring it back</h1>
          <p>Most sports gear spends the year in a cupboard. AnytimeGear rents it to you for the days you will actually use it.</p>
        </div>
      </header>

      <div className={`wrap ${s.body}`}>
        <section aria-labelledby="what">
          <h2 id="what">What we rent</h2>
          <p>Balls and rackets, skis and snowboards, kayaks and boards, tents and backpacks, bikes and skateboards. Each product page lists its specs, its daily rate and how many are free on every date.</p>
        </section>
        <section aria-labelledby="fair">
          <h2 id="fair">What you can expect</h2>
          <ul>
            <li>The price is the daily rate times the days, counting both the first and the last day.</li>
            <li>No online payment. You pay when you pick the gear up.</li>
            <li>Cancelling is free before the start day.</li>
            <li>The replacement value of every item is visible before you reserve it.</li>
          </ul>
        </section>
        <section aria-labelledby="ask">
          <h2 id="ask">What we ask of you</h2>
          <p>Bring the gear back by the end day, reasonably clean and in the state you got it. Tell us about any damage, so the next person does not find it first.</p>
        </section>
        <div><LinkButton to="/gear">Browse gear</LinkButton></div>
      </div>
    </>
  )
}
