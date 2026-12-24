import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useCategories, useLogout } from '../api/queries.ts'
import { useSession } from '../auth/session.tsx'
import { useBag } from '../bag/bag.ts'
import { Dialog } from '../ui/Dialog.tsx'
import { lineVar } from '../ui/format.ts'
import { BagIcon, MenuIcon, SearchIcon, UserIcon } from '../ui/icons.tsx'
import { useToast } from '../ui/Toast.tsx'
import s from './Header.module.css'

function useAccountLinks() {
  const { user } = useSession()
  const logout = useLogout()
  const navigate = useNavigate()
  const toast = useToast()
  // Leave first: a guarded page would otherwise redirect to sign-in as soon as the session ends.
  const signOut = async () => {
    await navigate('/')
    logout.mutate(undefined, { onError: (e) => toast(e.message, { tone: 'error' }) })
  }
  const links = user
    ? [{ to: '/rentals', label: 'My rentals' }, ...(user.role === 'staff' ? [{ to: '/staff', label: 'Staff desk' }] : [])]
    : []
  return { user, links, signOut }
}

function AccountMenu() {
  const { user, links, signOut } = useAccountLinks()
  const { pathname, search } = useLocation()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  if (!user) {
    const next = pathname.startsWith('/sign-') ? '' : `?next=${encodeURIComponent(pathname + search)}`
    return <Link className={s.action} to={`/sign-in${next}`}><UserIcon /> Sign in</Link>
  }
  return (
    <div className={s.account} ref={root}
      onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); root.current?.querySelector('button')?.focus() } }}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <button type="button" className={s.action} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <UserIcon /> {user.firstName}
      </button>
      {open && (
        <ul role="list" className={s.menu}>
          {links.map((l) => <li key={l.to}><Link to={l.to} onClick={() => setOpen(false)}>{l.label}</Link></li>)}
          <li><button type="button" onClick={() => { setOpen(false); void signOut() }}>Sign out</button></li>
        </ul>
      )}
    </div>
  )
}

function MobileMenu() {
  const [open, setOpen] = useState(false)
  const { pathname, search } = useLocation()
  const categories = useCategories().data ?? []
  const { user, links, signOut } = useAccountLinks()
  useEffect(() => setOpen(false), [pathname, search])
  const close = () => setOpen(false)

  return (
    <>
      <button type="button" className={s.burger} onClick={() => setOpen(true)} aria-label="Menu"><MenuIcon /></button>
      <Dialog open={open} onClose={close} title="Menu" variant="sheet">
        <nav aria-label="Menu" className={s.sheet}>
          <ul role="list">
            <li><Link to="/gear" onClick={close}>All gear</Link></li>
            {categories.map((c) => (
              <li key={c.id}>
                <Link to={`/gear?category=${c.slug}`} onClick={close}>
                  <span className={s.swatch} style={{ background: lineVar(c.line) }} />{c.name}
                </Link>
              </li>
            ))}
          </ul>
          <ul role="list">
            {links.map((l) => <li key={l.to}><Link to={l.to} onClick={close}>{l.label}</Link></li>)}
            {user
              ? <li><button type="button" onClick={() => { close(); void signOut() }}>Sign out</button></li>
              : <li><Link to="/sign-in" onClick={close}>Sign in</Link></li>}
            <li><Link to="/about" onClick={close}>About</Link></li>
          </ul>
        </nav>
      </Dialog>
    </>
  )
}

export function Header() {
  const categories = useCategories().data ?? []
  const { lines } = useBag()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const activeCategory = pathname === '/gear' ? params.get('category') : null
  const count = lines.reduce((n, l) => n + l.quantity, 0)

  return (
    <header className={s.header}>
      <div className={`wrap ${s.row}`}>
        <Link to="/" className={s.wordmark}>AnytimeGear</Link>
        <nav aria-label="Categories" className={s.nav}>
          <ul role="list">
            {categories.map((c) => (
              <li key={c.id}>
                <Link to={`/gear?category=${c.slug}`} aria-current={activeCategory === c.slug ? 'page' : undefined} style={{ '--line': lineVar(c.line) } as CSSProperties}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className={s.actions}>
          <Link to="/gear" className={s.action} aria-label="Search gear"><SearchIcon /></Link>
          <Link to="/bag" className={s.action} aria-label={`Bag, ${count} ${count === 1 ? 'item' : 'items'}`}>
            <BagIcon />
            <span className={s.bagLabel}>Bag</span>
            <span className={s.count} data-empty={count === 0 || undefined}>{count}</span>
          </Link>
          <div className={s.desktopAccount}><AccountMenu /></div>
          <MobileMenu />
        </div>
      </div>
    </header>
  )
}
