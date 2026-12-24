import { describe, expect, it } from 'vitest'
import {
  GearError,
  MemoryStore,
  messages,
  msg,
  seedCatalogue,
  translate,
  type Localized,
  type MessageKey,
  type ProductInput,
} from '../src/index.ts'
import { both, setup } from './helpers.ts'

// Cedilla forms of s and t: look almost like the comma-below letters Romanian uses, but are wrong.
const CEDILLA = /[\u015e\u015f\u0162\u0163]/

const params = { count: 2, max: 20, min: 8, days: 365, product: both('Kayak') }
const keys = Object.keys(messages.en) as MessageKey[]

function refOf(run: () => unknown): GearError {
  try {
    run()
  } catch (error) {
    if (error instanceof GearError) return error
    throw error
  }
  throw new Error('Expected a GearError')
}

// Keys used by the code are checked by the compiler (`msg` and the schema helpers take a MessageKey).
describe('messages', () => {
  it('has a non-empty text for every key in both languages', () => {
    expect(Object.keys(messages.ro).sort()).toEqual([...keys].sort())
    for (const key of keys) {
      for (const lang of ['en', 'ro'] as const) {
        const text = translate({ key, params }, lang)
        expect(text.trim(), `${lang} ${key}`).not.toBe('')
        expect(text, `${lang} ${key}`).not.toMatch(/undefined|NaN|\[object|#(?![0-9A-F]{6})/)
      }
    }
  })

  it('never uses cedilla letters', () => {
    for (const key of keys) expect(translate({ key, params }, 'ro'), key).not.toMatch(CEDILLA)
    expect(JSON.stringify(seedCatalogue())).not.toMatch(CEDILLA)
  })

  it('counts in the three Romanian forms', () => {
    const short = (count: number) => translate(msg('stock.short', { count, product: { en: 'Kayak', ro: 'Caiac' } }), 'ro')
    expect(short(1)).toContain('din „Caiac” mai este liberă doar 1 bucată.')
    expect(short(2)).toContain('mai sunt libere doar 2 bucăți.')
    expect(short(19)).toContain('19 bucăți.')
    expect(short(20)).toContain('20 de bucăți.')
    expect(short(101)).toContain('101 bucăți.')
    expect(translate(msg('period.tooLong', { max: 60 }), 'ro')).toBe('Poți închiria pentru cel mult 60 de zile.')
    expect(translate(msg('period.tooLong', { max: 1 }), 'en')).toBe('Rent for 1 day or fewer.')
  })

  it('localises params and falls back for unknown keys', () => {
    const ref = msg('stock.none', { product: { en: 'Tent', ro: 'Cort' } })
    expect(translate(ref, 'en')).toContain('Tent is fully booked')
    expect(translate(ref, 'ro')).toContain('„Cort”')
    for (const key of ['nope', 'toString', '__proto__']) expect(translate({ key }, 'en')).toBe(translate(msg('generic'), 'en'))
  })

  it('keeps the reference through toBody and from', () => {
    const error = new GearError('validation', msg('form.invalid'), { email: msg('email.required') })
    expect(error.message).toBe('Check the form and try again.')
    const copy = GearError.from(JSON.parse(JSON.stringify(error.toBody())))
    expect(copy.toBody()).toEqual(error.toBody())
    expect(copy.ref).toEqual({ key: 'form.invalid' })
  })
})

describe('validation', () => {
  it('says which language is missing', async () => {
    const { service, staff, input, category } = await setup()
    const bad = {
      ...input,
      name: { en: 'Ball', ro: ' ' },
      description: undefined,
      specs: [{ label: { ro: 'Mărime' }, value: both('7') }],
    } as unknown as ProductInput
    expect(refOf(() => service.staff.createProduct(staff, bad)).fields).toEqual({
      'name.ro': { key: 'productName.ro' },
      'description.en': { key: 'description.en' },
      'description.ro': { key: 'description.ro' },
      'specs.0.label.en': { key: 'specLabel.en' },
    })
    expect(refOf(() => service.staff.createCategory(staff, { name: { en: 'Ice', ro: '' }, line: 'sky' })).fields).toEqual({
      'name.ro': { key: 'categoryName.ro' },
    })
    const sub = { name: { en: '', ro: 'x'.repeat(61) }, categoryId: category.id }
    expect(refOf(() => service.staff.createSubcategory(staff, sub)).fields).toEqual({
      'name.en': { key: 'subcategoryName.en' },
      'name.ro': { key: 'text.tooLong', params: { max: 60 } },
    })
  })

  it('gives a general message for input that is not an object', async () => {
    const { service } = await setup()
    await expect(service.register(null as never)).rejects.toMatchObject({ ref: { key: 'form.invalid' } })
  })
})

describe('bilingual catalogue', () => {
  it('has both languages everywhere, with matching specs', () => {
    const { categories, subcategories, products } = seedCatalogue()
    const texts: Localized[] = [
      ...categories.map((c) => c.name),
      ...subcategories.map((s) => s.name),
      ...products.flatMap((p) => [p.name, p.description, ...p.specs.flatMap((s) => [s.label, s.value])]),
    ]
    for (const text of texts) {
      expect(text.en.trim()).not.toBe('')
      expect(text.ro.trim()).not.toBe('')
    }
    for (const p of products) {
      expect(p.specs).toHaveLength(3)
      expect(p.name.ro).not.toBe(p.name.en)
      expect(p.description.ro).not.toBe(p.description.en)
      expect(p.id).toBe(`prd-${p.slug}`)
    }
  })

  it('searches either language without diacritics', async () => {
    const { service } = await setup()
    const found = (q: string) => service.products({ q }).items.map((p) => p.slug)
    expect(found('bicicleta')).toHaveLength(4)
    expect(found('Bicicletă')).toEqual(found('bicicleta'))
    expect(found('rucsac').length).toBeGreaterThanOrEqual(3)
    expect(found('schiuri').length).toBeGreaterThanOrEqual(3)
    expect(found('zapada casca')).toHaveLength(2)
    expect(found('cort').length).toBeGreaterThanOrEqual(3)
    expect(found('kayak')).toEqual(found('caiac'))
  })

  it('makes slugs from the English name and versions its snapshot', async () => {
    const { service, staff } = await setup()
    expect(service.staff.createCategory(staff, { name: { en: 'Ice', ro: 'Gheață' }, line: 'sky' }).slug).toBe('ice')
    const store = new MemoryStore()
    expect(store.snapshot().version).toBe(2)
  })
})
