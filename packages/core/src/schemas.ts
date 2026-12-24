import { z } from 'zod'
import { daysInclusive, isDate } from './dates.ts'
import { GearError } from './errors.ts'
import type { MessageRef } from './i18n.ts'
import { msg, type MessageKey } from './messages.ts'
import { LINE_COLORS, MODEL_SHAPES } from './types.ts'

export const MAX_RENTAL_DAYS = 60
export const MAX_DAYS_AHEAD = 365
export const MAX_AVAILABILITY_DAYS = 120

/** Zod only carries strings, so a MessageRef rides inside one until `parse` unpacks it. */
const m = (key: MessageKey, params?: MessageRef['params']): string => JSON.stringify(msg(key, params))

const text = (required: MessageKey, max: number) =>
  z
    .string({ error: m(required) })
    .trim()
    .min(1, m(required))
    .max(max, m('text.tooLong', { max }))

/** Both languages are required; problems land on `<field>.en` and `<field>.ro`. */
const localized = (field: 'productName' | 'description' | 'specLabel' | 'specValue' | 'categoryName' | 'subcategoryName', max: number) =>
  z.preprocess(
    (value) => (typeof value === 'object' && value !== null ? value : {}),
    z.object({ en: text(`${field}.en`, max), ro: text(`${field}.ro`, max) }),
  )

const id = z.string({ error: m('item.required') }).min(1, m('item.required')).max(64, m('item.idTooLong'))

const whole = (key: MessageKey, min: number, max: number) => {
  const message = m(key)
  return z.number({ error: message }).int(message).min(min, message).max(max, message)
}

const date = z.string({ error: m('date.required') }).refine(isDate, m('date.invalid'))

const email = z
  .string({ error: m('email.required') })
  .trim()
  .toLowerCase()
  .max(254, m('email.tooLong'))
  .pipe(z.email(m('email.invalid')))

const password = z
  .string({ error: m('password.choose') })
  .min(8, m('password.tooShort', { min: 8 }))
  .max(200, m('password.tooLong', { max: 200 }))
  .refine((p) => /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p), m('password.weak'))

const phone = z
  .string({ error: m('phone.required') })
  .max(40, m('phone.tooLong'))
  .transform((p) => p.replace(/[\s-]/g, ''))
  .pipe(z.string().regex(/^\+?\d{7,15}$/, m('phone.invalid')))

export const registerSchema = z.object({
  email,
  password,
  firstName: text('firstName.required', 60),
  lastName: text('lastName.required', 60),
  phone,
})

export const loginSchema = z.object({
  email: z.string({ error: m('email.required') }).trim().toLowerCase().min(1, m('email.required')).max(254, m('email.tooLong')),
  password: z
    .string({ error: m('password.required') })
    .min(1, m('password.required'))
    .max(200, m('password.tooLong', { max: 200 })),
})

type Range = { start: string; end: string }
const checkRange = ({ start, end }: Range, ctx: z.RefinementCtx): void => {
  if (!isDate(start) || !isDate(end)) return
  if (end < start) ctx.addIssue({ code: 'custom', path: ['end'], message: m('period.endBeforeStart') })
  else if (daysInclusive(start, end) > MAX_RENTAL_DAYS)
    ctx.addIssue({ code: 'custom', path: ['end'], message: m('period.tooLong', { max: MAX_RENTAL_DAYS }) })
}

export const periodSchema = z.object({ start: date, end: date }, { error: m('period.required') }).superRefine(checkRange)

const quantity = whole('quantity.invalid', 1, 10_000)

export const createOrderSchema = z
  .object({
    start: date,
    end: date,
    items: z
      .array(z.object({ productId: id, quantity }), { error: m('bag.empty') })
      .min(1, m('bag.empty'))
      .max(50, m('bag.tooManyLines', { max: 50 })),
  })
  .superRefine(checkRange)

const hex = z.string({ error: m('color.required') }).regex(/^#[0-9a-fA-F]{6}$/, m('color.invalid'))

export const productInputSchema = z.object({
  name: localized('productName', 120),
  brand: text('brand.required', 60),
  description: localized('description', 1000),
  specs: z
    .array(z.object({ label: localized('specLabel', 60), value: localized('specValue', 120) }), { error: m('specs.list') })
    .max(20, m('specs.tooMany', { max: 20 })),
  dailyRate: whole('dailyRate.invalid', 1, 10_000_000),
  replacementValue: whole('replacementValue.invalid', 0, 100_000_000),
  capacity: whole('capacity.invalid', 0, 10_000),
  subcategoryId: id,
  shape: z.enum(MODEL_SHAPES, { error: m('shape.invalid') }),
  colors: z.tuple([hex, hex], { error: m('colors.two') }),
})

export const categoryInputSchema = z.object({
  name: localized('categoryName', 60),
  line: z.enum(LINE_COLORS, { error: m('line.invalid') }),
})

export const subcategoryInputSchema = z.object({ name: localized('subcategoryName', 60), categoryId: id })

const slug = z.string().max(100, m('filter.tooLong'))
const rate = z.number({ error: m('price.number') }).min(0, m('price.negative'))

export const productQuerySchema = z.object({
  q: z.string().trim().max(100, m('search.tooLong', { max: 100 })).optional(),
  category: slug.optional(),
  subcategory: slug.optional(),
  brands: z.array(z.string().max(60, m('brand.tooLong'))).max(50, m('brands.tooMany', { max: 50 })).optional(),
  minRate: rate.optional(),
  maxRate: rate.optional(),
  start: date.optional(),
  end: date.optional(),
  quantity: quantity.optional(),
  sort: z.enum(['popular', 'newest', 'price-asc', 'price-desc'], { error: m('sort.invalid') }).optional(),
})

/** Zod's own texts (a body that is not an object, say) become the general form message. */
function unpack(message: string): MessageRef {
  return message.startsWith('{"key":') ? (JSON.parse(message) as MessageRef) : msg('form.invalid')
}

/** Validates `input`, turning problems into a GearError with a message per field. */
export function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  const fields: Record<string, MessageRef> = {}
  for (const issue of result.error.issues) fields[issue.path.join('.') || 'form'] ??= unpack(issue.message)
  throw new GearError('validation', Object.values(fields)[0] ?? msg('form.invalid'), fields)
}
