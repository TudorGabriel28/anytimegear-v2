import { describe, expect, it } from 'vitest'
import { detectLanguage } from './detect.ts'
import { en } from './en/index.ts'
import { formats, plural } from './format.ts'
import { ro } from './ro/index.ts'

const sources = import.meta.glob<string>('./ro/*.ts', { query: '?raw', import: 'default', eager: true })

/** Every plain string in a dictionary, with its path. Functions are covered by the source check. */
function strings(value: unknown, path: string): [string, string][] {
  if (typeof value === 'string') return [[path, value]]
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => strings(v, `${path}.${k}`))
  return []
}

describe('dictionaries', () => {
  it('use comma-below ș and ț, never the cedilla forms', () => {
    expect(Object.keys(sources).length).toBeGreaterThanOrEqual(4)
    for (const [file, text] of Object.entries(sources)) expect(text, file).not.toMatch(/[\u015E\u015F\u0162\u0163]/)
  })

  it('have no empty strings', () => {
    for (const [path, text] of [...strings(en, 'en'), ...strings(ro, 'ro')]) expect(text.trim(), path).not.toBe('')
    for (const [file, text] of Object.entries(sources)) expect(text, file).not.toMatch(/:\s*(''|""|``)\s*[,}\n]/)
  })
})

describe('formats', () => {
  it('counts days with the right plural form', () => {
    expect([1, 3, 20].map(formats.en.days)).toEqual(['1 day', '3 days', '20 days'])
    expect([1, 3, 19, 20, 101, 120].map(formats.ro.days)).toEqual(['1 zi', '3 zile', '19 zile', '20 de zile', '101 zile', '120 de zile'])
    expect(plural('ro', 0, { one: 'produs', few: 'produse', other: 'de produse' })).toBe('0 produse')
  })

  it('writes money and dates for the language', () => {
    expect(formats.en.money(123450)).toBe('$1,234.50')
    expect(formats.ro.money(123450).replace(/\s/g, ' ')).toBe('1.234,50 USD')
    expect(formats.en.period({ start: '2027-01-08', end: '2027-01-10' })).toBe('Fri, Jan 8 to Sun, Jan 10')
    expect(formats.ro.period({ start: '2027-01-08', end: '2027-01-10' })).toMatch(/^vin\.?, 8 ian\.? – dum\.?, 10 ian\.?$/)
    expect(formats.ro.period({ start: '2027-01-08', end: '2027-01-08' })).not.toContain('–')
    expect(formats.ro.month('2027-01-01')).toBe('ianuarie 2027')
  })
})

describe('language detection', () => {
  it('prefers the saved choice', () => expect(detectLanguage('ro', ['en-US'])).toBe('ro'))
  it('takes the first browser language we have', () => {
    expect(detectLanguage(null, ['fr-FR', 'ro-RO', 'en'])).toBe('ro')
    expect(detectLanguage(null, ['en-GB', 'ro'])).toBe('en')
  })
  it('falls back to English', () => {
    expect(detectLanguage('de', ['fr'])).toBe('en')
    expect(detectLanguage(null, [])).toBe('en')
  })
})
