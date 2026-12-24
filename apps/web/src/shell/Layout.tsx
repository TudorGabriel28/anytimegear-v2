import { useEffect, useRef, useState } from 'react'
import { Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router'
import { isLocalMode } from '../api/index.ts'
import { useI18n } from '../i18n/index.tsx'
import { CloseIcon } from '../ui/icons.tsx'
import { ToastProvider } from '../ui/Toast.tsx'
import { Footer } from './Footer.tsx'
import { Header } from './Header.tsx'
import s from './Layout.module.css'

const NOTICE = 'anytimegear.notice.dismissed'

function DemoNotice() {
  const { t } = useI18n()
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(NOTICE) === '1' } catch { return false }
  })
  if (hidden) return null
  const dismiss = () => {
    setHidden(true)
    try { localStorage.setItem(NOTICE, '1') } catch { /* stays dismissed for this visit */ }
  }
  return (
    <aside className={s.notice} aria-label={t.shop.demo.noticeLabel}>
      <p>{t.shop.demo.notice}</p>
      <button type="button" onClick={dismiss} aria-label={t.shop.demo.dismiss}><CloseIcon width={16} height={16} /></button>
    </aside>
  )
}

export function Layout() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  const navigation = useNavigation()
  const main = useRef<HTMLElement>(null)
  const previous = useRef(pathname)

  // After a page change, move focus to the content so keyboard and screen reader users start there.
  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  // Toasts live inside the router so their actions can link.
  return (
    <ToastProvider>
      <div className={s.shell}>
        <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus() }}>{t.shop.header.skip}</a>
        {isLocalMode && <DemoNotice />}
        <Header />
        {navigation.state !== 'idle' && <div className={s.progress} role="progressbar" aria-label={t.shop.header.loadingPage} />}
        <main id="main" ref={main} tabIndex={-1} className={s.main}>
          <Outlet />
        </main>
        <Footer />
        {/* A fresh load always has the key "default", so tell those apart by address. */}
        <ScrollRestoration getKey={(l) => (l.key === 'default' ? l.pathname + l.search : l.key)} />
      </div>
    </ToastProvider>
  )
}
