import { describe, expect, it } from 'vitest'
import { account } from '../../i18n/ro/account.ts'
import { staff } from '../../i18n/ro/staff.ts'

/** Every text in a dictionary; functions are called with counts that hit each plural form. */
function texts(node: unknown, path: string): [string, string][] {
  if (typeof node === 'string') return [[path, node]]
  if (typeof node === 'function') return [1, 3, 20].flatMap((n) => texts((node as (...args: unknown[]) => unknown)(n, n), `${path}(${n})`))
  return Object.entries(node as object).flatMap(([key, value]) => texts(value, `${path}.${key}`))
}

describe.each([['account', account], ['staff', staff]])('Romanian %s texts', (name, dictionary) => {
  it('are filled in and use comma-below letters', () => {
    for (const [path, text] of texts(dictionary, name)) {
      expect(text.trim(), path).not.toBe('')
      expect(text, path).not.toMatch(/[\u015e\u015f\u0162\u0163]/)
    }
  })
})
