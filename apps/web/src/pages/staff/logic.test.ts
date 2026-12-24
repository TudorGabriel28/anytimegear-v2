import { registerSchema, type OrderPhase } from '@anytimegear/core'
import { describe, expect, it } from 'vitest'
import { groupOrders, timeline } from '../account/orders.ts'
import { PASSWORD_RULES } from '../account/password.ts'
import { dollarsText, parseDollars, parseWhole } from './money.ts'

describe('parseDollars', () => {
  it('converts to cents without float error', () => {
    expect(parseDollars('19.99')).toBe(1999)
    expect(parseDollars('0.29')).toBe(29)
    expect(parseDollars('$1,234.5')).toBe(123450)
    expect(parseDollars('.5')).toBe(50)
    expect(parseDollars(' 12 ')).toBe(1200)
  })
  it('rejects anything else', () => {
    for (const bad of ['', '.', '-1', '1.234', 'abc', '1,23', '1e3']) expect(parseDollars(bad), bad).toBeNull()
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
