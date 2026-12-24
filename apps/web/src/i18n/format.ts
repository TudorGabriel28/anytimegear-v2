import { daysInclusive, type Language, type Period } from '@anytimegear/core'

export interface Forms { one: string; few?: string; other: string }

const LOCALE: Record<Language, string> = { en: 'en-US', ro: 'ro-RO' }

/** "1 day" / "3 days"; Romanian adds "de" from 20 up: "1 zi" / "3 zile" / "20 de zile". */
export function plural(lang: Language, n: number, forms: Forms): string {
  const rule = new Intl.PluralRules(LOCALE[lang]).select(n)
  const form = rule === 'one' ? forms.one : rule === 'few' ? (forms.few ?? forms.other) : forms.other
  return `${new Intl.NumberFormat(LOCALE[lang]).format(n)} ${form}`
}

const DAYS: Record<Language, Forms> = {
  en: { one: 'day', other: 'days' },
  ro: { one: 'zi', few: 'zile', other: 'de zile' },
}

function create(lang: Language) {
  const locale = LOCALE[lang]
  const utc = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' })
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' })
  const day = utc({ weekday: 'short', month: 'short', day: 'numeric' })
  const long = utc({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  const month = utc({ month: 'long', year: 'numeric' })
  const weekday = utc({ weekday: 'short' })
  const date = (d: string) => day.format(Date.parse(d))
  return {
    /** Prices are in US dollars in both languages. */
    money: (cents: number) => money.format(cents / 100),
    date,
    dateLong: (d: string) => long.format(Date.parse(d)),
    month: (d: string) => month.format(Date.parse(d)),
    weekday: (d: string) => weekday.format(Date.parse(d)),
    days: (n: number) => plural(lang, n, DAYS[lang]),
    period: ({ start, end }: Period) =>
      start === end ? date(start) : lang === 'ro' ? `${date(start)} – ${date(end)}` : `${date(start)} to ${date(end)}`,
    periodDays: ({ start, end }: Period) => daysInclusive(start, end),
  }
}

export type Format = ReturnType<typeof create>
export const formats: Record<Language, Format> = { en: create('en'), ro: create('ro') }
