import { z } from 'zod'
import { daysInclusive, isDate } from './dates.ts'
import { GearError } from './errors.ts'
import { LINE_COLORS, MODEL_SHAPES } from './types.ts'

export const MAX_RENTAL_DAYS = 60
export const MAX_DAYS_AHEAD = 365
export const MAX_AVAILABILITY_DAYS = 120

const text = (what: string, max: number) =>
  z
    .string({ error: `Enter ${what}.` })
    .trim()
    .min(1, `Enter ${what}.`)
    .max(max, `Keep this under ${max} characters.`)

const id = z.string({ error: 'Choose an item.' }).min(1, 'Choose an item.').max(64, 'That id is too long.')

const whole = (message: string, min: number, max: number) =>
  z.number({ error: message }).int(message).min(min, message).max(max, message)

const date = z.string({ error: 'Pick a date.' }).refine(isDate, 'Pick a valid date.')

const email = z
  .string({ error: 'Enter your email address.' })
  .trim()
  .toLowerCase()
  .max(254, 'That email address is too long.')
  .pipe(z.email('Enter an email address like name@example.com.'))

const password = z
  .string({ error: 'Choose a password.' })
  .min(8, 'Use at least 8 characters.')
  .max(200, 'Use 200 characters or fewer.')
  .refine(
    (p) => /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p),
    'Add an uppercase letter, a lowercase letter, a number and a symbol.',
  )

const phone = z
  .string({ error: 'Enter your phone number.' })
  .max(40, 'That phone number is too long.')
  .transform((p) => p.replace(/[\s-]/g, ''))
  .pipe(z.string().regex(/^\+?\d{7,15}$/, 'Enter 7 to 15 digits, with an optional + in front.'))

export const registerSchema = z.object({
  email,
  password,
  firstName: text('your first name', 60),
  lastName: text('your last name', 60),
  phone,
})

export const loginSchema = z.object({
  email: z.string({ error: 'Enter your email address.' }).trim().toLowerCase().min(1, 'Enter your email address.').max(254, 'That email address is too long.'),
  password: z.string({ error: 'Enter your password.' }).min(1, 'Enter your password.').max(200, 'Use 200 characters or fewer.'),
})

type Range = { start: string; end: string }
const checkRange = ({ start, end }: Range, ctx: z.RefinementCtx): void => {
  if (!isDate(start) || !isDate(end)) return
  if (end < start) ctx.addIssue({ code: 'custom', path: ['end'], message: 'Pick an end date on or after the start date.' })
  else if (daysInclusive(start, end) > MAX_RENTAL_DAYS)
    ctx.addIssue({ code: 'custom', path: ['end'], message: `Rent for ${MAX_RENTAL_DAYS} days or fewer.` })
}

export const periodSchema = z.object({ start: date, end: date }, { error: 'Pick your dates.' }).superRefine(checkRange)

const quantity = whole('Choose a quantity of 1 or more.', 1, 10_000)

export const createOrderSchema = z
  .object({
    start: date,
    end: date,
    items: z
      .array(z.object({ productId: id, quantity }), { error: 'Your bag is empty. Add some gear first.' })
      .min(1, 'Your bag is empty. Add some gear first.')
      .max(50, 'Reserve 50 lines or fewer at a time.'),
  })
  .superRefine(checkRange)

const hex = z.string({ error: 'Pick a colour.' }).regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour like #2C62F0.')

export const productInputSchema = z.object({
  name: text('a product name', 120),
  brand: text('a brand', 60),
  description: text('a description', 1000),
  specs: z
    .array(z.object({ label: text('a label', 60), value: text('a value', 120) }), { error: 'Add the specs as a list.' })
    .max(20, 'Add 20 specs or fewer.'),
  dailyRate: whole('Enter a daily rate above zero.', 1, 10_000_000),
  replacementValue: whole('Enter a replacement value of zero or more.', 0, 100_000_000),
  capacity: whole('Enter how many units you own (0 or more).', 0, 10_000),
  subcategoryId: id,
  shape: z.enum(MODEL_SHAPES, { error: 'Choose a model shape.' }),
  colors: z.tuple([hex, hex], { error: 'Pick two colours.' }),
})

export const categoryInputSchema = z.object({
  name: text('a category name', 60),
  line: z.enum(LINE_COLORS, { error: 'Choose a line colour.' }),
})

export const subcategoryInputSchema = z.object({ name: text('a subcategory name', 60), categoryId: id })

const slug = z.string().max(100, 'That filter is too long.')
const rate = z.number({ error: 'Enter a price as a number.' }).min(0, 'Enter a price of zero or more.')

export const productQuerySchema = z.object({
  q: z.string().trim().max(100, 'Search with 100 characters or fewer.').optional(),
  category: slug.optional(),
  subcategory: slug.optional(),
  brands: z.array(z.string().max(60, 'That brand is too long.')).max(50, 'Choose 50 brands or fewer.').optional(),
  minRate: rate.optional(),
  maxRate: rate.optional(),
  start: date.optional(),
  end: date.optional(),
  quantity: quantity.optional(),
  sort: z.enum(['popular', 'newest', 'price-asc', 'price-desc'], { error: 'Choose a sort order from the list.' }).optional(),
})

/** Validates `input`, turning problems into a GearError with a message per field. */
export function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  const fields: Record<string, string> = {}
  for (const issue of result.error.issues) fields[issue.path.join('.') || 'form'] ??= issue.message
  throw new GearError('validation', Object.values(fields)[0] ?? 'Check the form and try again.', fields)
}
