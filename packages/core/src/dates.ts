/** Calendar-day helpers on `YYYY-MM-DD` strings. All arithmetic is in UTC, so DST never shifts a day. */
const DAY = 86_400_000

export const isDate = (s: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(Date.parse(s)).toISOString().slice(0, 10) === s

export const addDays = (date: string, n: number): string =>
  new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10)

/** Inclusive length: the same day counts as 1. */
export const daysInclusive = (start: string, end: string): number =>
  Math.round((Date.parse(end) - Date.parse(start)) / DAY) + 1

/** Today in the viewer's (or server's) local time zone. */
export const localToday = (now = new Date()): string =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
