import { NavLink } from 'react-router'
import s from './Staff.module.css'

export function StaffNav() {
  return (
    <nav aria-label="Staff desk" className={s.nav}>
      <ul role="list">
        <li><NavLink to="/staff" end>Orders</NavLink></li>
        <li><NavLink to="/staff/products">Products</NavLink></li>
        <li><NavLink to="/staff/categories">Categories</NavLink></li>
      </ul>
    </nav>
  )
}
