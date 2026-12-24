import { NavLink } from 'react-router'
import { useI18n } from '../../i18n/index.tsx'
import s from './Staff.module.css'

export function StaffNav() {
  const words = useI18n().t.staff.nav
  return (
    <nav aria-label={words.label} className={s.nav}>
      <ul role="list">
        <li><NavLink to="/staff" end>{words.orders}</NavLink></li>
        <li><NavLink to="/staff/products">{words.products}</NavLink></li>
        <li><NavLink to="/staff/categories">{words.categories}</NavLink></li>
      </ul>
    </nav>
  )
}
