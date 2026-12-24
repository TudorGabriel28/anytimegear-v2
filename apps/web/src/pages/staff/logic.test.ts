import { registerSchema, type OrderPhase, type StaffOrderView } from '@anytimegear/core'
import { describe, expect, it } from 'vitest'
import { groupOrders, timeline } from '../account/orders.ts'
import { PASSWORD_RULES } from '../account/password.ts'
import { dollarsText, parseDollars, parseWhole } from './money.ts'
import { searchOrders, sortOrders } from './orderTable.ts'
import { canCopyEnglish, copyEnglish, emptyDraft, readDraft } from './productDraft.ts'
import { matchesProduct } from './productSearch.ts'

describe('parseDollars', () => {
  it('converts to cents without float error', () => {
    expect(parseDollars('19.99')).toBe(1999)
    expect(parseDollars('0.29')).toBe(29)
    expect(parseDollars('$1,234.5')).toBe(123450)
    expect(parseDollars('.5')).toBe(50)
    expect(parseDollars(' 12 ')).toBe(1200)
  })
  it('rejects anything else', () => {
    for (const bad of ['', '.', '-1', '1.234', 'abc', '1,2,3', '1.234,50', '1e3']) expect(parseDollars(bad), bad).toBeNull()
  })
  it('accepts a decimal comma as written in Romanian', () => {
    expect(parseDollars('24,50')).toBe(2450)
    expect(parseDollars('24,5')).toBe(2450)
    expect(parseDollars('1,234')).toBe(123400)
  })
  it('round-trips', () => {
    for (const cents of [0, 5, 100, 1999, 123450]) expect(parseDollars(dollarsText(cents))).toBe(cents)
  })
  it('reads whole units', () => {
    expect(parseWhole('8')).toBe(8)
    expect(parseWhole('1.5')).toBeNull()
  })
})

const order = (phase: OrderPhase, start: string, end: string) => ({ phase, start, end })

describe('orders', () => {
  it('groups by phase with overdue first', () => {
    const late = order('overdue', '2027-01-01', '2027-01-09')
    const active = order('active', '2027-01-08', '2027-01-08')
    const soon = order('upcoming', '2027-02-01', '2027-02-02')
    const later = order('upcoming', '2027-03-01', '2027-03-02')
    const old = order('returned', '2026-01-01', '2026-01-02')
    const dropped = order('cancelled', '2026-05-01', '2026-05-02')
    expect(groupOrders([later, old, active, soon, dropped, late])).toEqual({
      out: [late, active], upcoming: [soon, later], past: [dropped, old],
    })
  })
  it('places today on the time bar', () => {
    expect(timeline(order('active', '2027-01-01', '2027-01-04'), '2027-01-02').today).toBe(0.375)
    expect(timeline(order('overdue', '2027-01-01', '2027-01-02'), '2027-01-04').booked).toBe(0.5)
    expect(timeline(order('upcoming', '2027-01-05', '2027-01-06'), '2027-01-01').today).toBeNull()
  })
})

describe('password rules', () => {
  it('agree with the schema', () => {
    for (const p of ['', 'short1!', 'alllower1!', 'ALLUPPER1!', 'NoNumber!!', 'NoSymbol12', 'Good-pass1', `Aa1!${'x'.repeat(200)}`]) {
      expect(PASSWORD_RULES.every((r) => r.met(p)), p).toBe(registerSchema.shape.password.safeParse(p).success)
    }
  })
})

describe('staff search', () => {
  const bike = {
    name: { en: 'City bike', ro: 'Bicicletă de oraș' }, brand: 'Trek',
    subcategory: { id: 's', slug: 'bikes', categoryId: 'c', name: { en: 'Bikes', ro: 'Biciclete' } },
  }
  it('matches products in both languages, ignoring diacritics', () => {
    for (const q of ['', 'city', 'bicicleta oras', 'ORAȘ trek', 'biciclete']) expect(matchesProduct(bike, q), q).toBe(true)
    expect(matchesProduct(bike, 'kayak')).toBe(false)
  })
  it('matches and sorts customers ignoring diacritics', () => {
    const order = (reference: string, firstName: string) =>
      ({ reference, customer: { id: '', email: '', firstName, lastName: 'X', phone: '' } }) as StaffOrderView
    const orders = [order('AG-2', 'Ștefan'), order('AG-1', 'Sorin')]
    expect(searchOrders(orders, 'stefan')).toEqual([orders[0]])
    expect(sortOrders(orders, { key: 'customer', dir: 'asc' }, 'ro').map((o) => o.reference)).toEqual(['AG-1', 'AG-2'])
  })
})

describe('bilingual product draft', () => {
  const draft = { ...emptyDraft(), name: { en: 'Kayak', ro: '' }, description: { en: 'Stable', ro: 'Stabil' } }
  it('reports each missing language by path', () => {
    expect(readDraft(draft).errors['name.ro']).toEqual(expect.objectContaining({ key: 'productName.ro' }))
    expect(readDraft(draft).errors['name.en']).toBeUndefined()
  })
  it('copies English into blank Romanian fields only', () => {
    expect(canCopyEnglish(draft)).toBe(true)
    const copied = copyEnglish(draft)
    expect([copied.name.ro, copied.description.ro]).toEqual(['Kayak', 'Stabil'])
    expect(canCopyEnglish(copied)).toBe(false)
  })
})
