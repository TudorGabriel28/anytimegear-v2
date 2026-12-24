import { useEffect, useRef, useState } from 'react'
import { Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router'
import { isLocalMode } from '../api/index.ts'
import { CloseIcon } from '../ui/icons.tsx'
import { ToastProvider } from '../ui/Toast.tsx'
import { Footer } from './Footer.tsx'
import { Header } from './Header.tsx'
import s from './Layout.module.css'

const NOTICE = 'anytimegear.notice.dismissed'

function DemoNotice() {
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(NOTICE) === '1' } catch { return false }
  })
  if (hidden) return null
  const dismiss = () => {
    setHidden(true)
    try { localStorage.setItem(NOTICE, '1') } catch { /* stays dismissed for this visit */ }
  }
  return (
    <aside className={s.notice} aria-label="About this demo">
      <p>Demo shop: everything you do is saved in this browser only.</p>
      <button type="button" onClick={dismiss} aria-label="Dismiss demo notice"><CloseIcon width={16} height={16} /></button>
    </aside>
  )
}

export function Layout() {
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
        <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus() }}>Skip to content</a>
        {isLocalMode && <DemoNotice />}
        <Header />
        {navigation.state !== 'idle' && <div className={s.progress} role="progressbar" aria-label="Loading page" />}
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
