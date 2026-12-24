import type { ReactNode, SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

const Icon = ({ children, ...props }: IconProps & { children: ReactNode }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true" focusable="false" {...props}>
    {children}
  </svg>
)

export const SearchIcon = (p: IconProps) => <Icon {...p}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 5 5" /></Icon>
export const BagIcon = (p: IconProps) => <Icon {...p}><path d="M4 8h16l-1 13H5L4 8Z" /><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10" /></Icon>
export const UserIcon = (p: IconProps) => <Icon {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4.500 4-6.500 8-6.500s7 2 8 6.500" /></Icon>
export const MenuIcon = (p: IconProps) => <Icon {...p}><path d="M3 6h18M3 12h18M3 18h18" /></Icon>
export const CloseIcon = (p: IconProps) => <Icon {...p}><path d="m5 5 14 14M19 5 5 19" /></Icon>
export const ChevronLeftIcon = (p: IconProps) => <Icon {...p}><path d="m14.5 5-7 7 7 7" /></Icon>
export const ChevronRightIcon = (p: IconProps) => <Icon {...p}><path d="m9.500 5 7 7-7 7" /></Icon>
export const CalendarIcon = (p: IconProps) => <Icon {...p}><path d="M4 6h16v15H4zM4 10.500h16M8.500 3v5M15.500 3v5" /></Icon>
export const PlusIcon = (p: IconProps) => <Icon {...p}><path d="M12 5v14M5 12h14" /></Icon>
export const MinusIcon = (p: IconProps) => <Icon {...p}><path d="M5 12h14" /></Icon>
export const ArrowIcon = (p: IconProps) => <Icon {...p}><path d="M4 12h15M13 6l6 6-6 6" /></Icon>
