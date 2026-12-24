import { parse, productInputSchema, GearError, type Localized, type MessageRef, type ModelShape, type Product, type ProductInput } from '@anytimegear/core'
import { dollarsText, parseDollars, parseWhole } from './money.ts'

export interface SpecDraft { key: number; label: Localized; value: Localized }
/** A core message, or one of this form's own (by dictionary key). Words are picked when shown. */
export type DraftError = MessageRef | { own: 'invalidDailyRate' | 'invalidReplacementValue' }
export interface ProductDraft {
  name: Localized
  brand: string
  description: Localized
  dailyRate: string
  replacementValue: string
  capacity: string
  subcategoryId: string
  specs: SpecDraft[]
  shape: ModelShape
  colors: [string, string]
}

export const emptyDraft = (): ProductDraft => ({
  name: { en: '', ro: '' }, brand: '', description: { en: '', ro: '' }, dailyRate: '', replacementValue: '', capacity: '1', subcategoryId: '',
  specs: [], shape: 'basketball', colors: ['#2c62f0', '#ffc72e'],
})

export const draftOf = (p: Product): ProductDraft => ({
  name: { ...p.name },
  brand: p.brand,
  description: { ...p.description },
  dailyRate: dollarsText(p.dailyRate),
  replacementValue: dollarsText(p.replacementValue),
  capacity: String(p.capacity),
  subcategoryId: p.subcategoryId,
  specs: p.specs.map((spec, key) => ({ key, ...spec })),
  shape: p.shape,
  colors: [...p.colors],
})

/** Fills the Romanian fields that are still blank with their English text. */
export function copyEnglish(draft: ProductDraft): ProductDraft {
  const fill = ({ en, ro }: Localized): Localized => ({ en, ro: ro.trim() ? ro : en })
  return {
    ...draft,
    name: fill(draft.name),
    description: fill(draft.description),
    specs: draft.specs.map((spec) => ({ ...spec, label: fill(spec.label), value: fill(spec.value) })),
  }
}

export const canCopyEnglish = ({ name, description, specs }: ProductDraft): boolean =>
  [name, description, ...specs.flatMap((spec) => [spec.label, spec.value])].some(({ en, ro }) => en.trim() && !ro.trim())

/** The input to save, or a message per field. */
export function readDraft(draft: ProductDraft): { input: ProductInput; errors: Record<string, DraftError> } {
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
  let errors: Record<string, DraftError> = {}
  try {
    parse(productInputSchema, input)
  } catch (error) {
    if (!(error instanceof GearError)) throw error
    errors = { ...error.fields }
  }
  if (errors.dailyRate && parseDollars(draft.dailyRate) == null) errors.dailyRate = { own: 'invalidDailyRate' }
  if (errors.replacementValue && parseDollars(draft.replacementValue) == null) errors.replacementValue = { own: 'invalidReplacementValue' }
  if (errors.subcategoryId) errors.subcategoryId = { key: 'subcategory.choose' }
  return { input, errors }
}
