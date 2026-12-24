import { parse, productInputSchema, GearError, type ModelShape, type Product, type ProductInput } from '@anytimegear/core'
import { dollarsText, parseDollars, parseWhole } from './money.ts'

export interface SpecDraft { key: number; label: string; value: string }
export interface ProductDraft {
  name: string
  brand: string
  description: string
  dailyRate: string
  replacementValue: string
  capacity: string
  subcategoryId: string
  specs: SpecDraft[]
  shape: ModelShape
  colors: [string, string]
}

export const emptyDraft = (): ProductDraft => ({
  name: '', brand: '', description: '', dailyRate: '', replacementValue: '', capacity: '1', subcategoryId: '',
  specs: [], shape: 'basketball', colors: ['#2c62f0', '#ffc72e'],
})

export const draftOf = (p: Product): ProductDraft => ({
  name: p.name,
  brand: p.brand,
  description: p.description,
  dailyRate: dollarsText(p.dailyRate),
  replacementValue: dollarsText(p.replacementValue),
  capacity: String(p.capacity),
  subcategoryId: p.subcategoryId,
  specs: p.specs.map((spec, key) => ({ key, ...spec })),
  shape: p.shape,
  colors: [...p.colors],
})

/** The input to save, or a message per field. */
export function readDraft(draft: ProductDraft): { input: ProductInput; errors: Record<string, string> } {
  const input: ProductInput = {
    name: draft.name,
    brand: draft.brand,
    description: draft.description,
    dailyRate: parseDollars(draft.dailyRate) ?? Number.NaN,
    replacementValue: parseDollars(draft.replacementValue) ?? Number.NaN,
    capacity: parseWhole(draft.capacity) ?? Number.NaN,
    subcategoryId: draft.subcategoryId,
    specs: draft.specs.map(({ label, value }) => ({ label, value })),
    shape: draft.shape,
    colors: draft.colors,
  }
  let errors: Record<string, string> = {}
  try {
    parse(productInputSchema, input)
  } catch (error) {
    if (!(error instanceof GearError)) throw error
    errors = { ...error.fields }
  }
  if (errors.dailyRate && parseDollars(draft.dailyRate) == null) errors.dailyRate = 'Enter dollars like 24 or 24.50.'
  if (errors.replacementValue && parseDollars(draft.replacementValue) == null) errors.replacementValue = 'Enter dollars like 300 or 299.99.'
  if (errors.subcategoryId) errors.subcategoryId = 'Choose a subcategory.'
  return { input, errors }
}
