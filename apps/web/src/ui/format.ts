/** Language-free helpers. Dates, money and counts in words come from `useI18n().f`. */
import { daysInclusive, type LineColor, type Period } from '@anytimegear/core'

export const periodDays = ({ start, end }: Period): number => daysInclusive(start, end)

export const lineVar = (line: LineColor): string => `var(--line-${line})`
