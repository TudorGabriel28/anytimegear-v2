import { daysInclusive, type LineColor, type Period } from '@anytimegear/core'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const formatMoney = (cents: number): string => money.format(cents / 100)

const dayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
const longFmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const monthFmt = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** "Fri, Jan 8" */
export const formatDate = (date: string): string => dayFmt.format(Date.parse(date))
export const formatDateLong = (date: string): string => longFmt.format(Date.parse(date))
export const formatMonth = (date: string): string => monthFmt.format(Date.parse(date))
export const formatDays = (n: number): string => (n === 1 ? '1 day' : `${n} days`)
/** "Fri, Jan 8 to Sun, Jan 10" (one date when the rental is a single day). */
export const formatPeriod = ({ start, end }: Period): string =>
  start === end ? formatDate(start) : `${formatDate(start)} to ${formatDate(end)}`
export const periodDays = ({ start, end }: Period): number => daysInclusive(start, end)

export const lineVar = (line: LineColor): string => `var(--line-${line})`
