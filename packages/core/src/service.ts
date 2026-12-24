import { addDays, daysInclusive, isDate } from './dates.ts'
import { GearError } from './errors.ts'
import {
  MAX_AVAILABILITY_DAYS,
  MAX_DAYS_AHEAD,
  categoryInputSchema,
  createOrderSchema,
  loginSchema,
  parse,
  periodSchema,
  productInputSchema,
  productQuerySchema,
  registerSchema,
  subcategoryInputSchema,
} from './schemas.ts'
import type { Store, Table } from './store.ts'
import type {
  Category,
  CategoryInput,
  CategoryTree,
  CreateOrderInput,
  DayAvailability,
  LoginInput,
  Order,
  OrderLine,
  OrderPhase,
  OrderView,
  Period,
  Product,
  ProductInput,
  ProductList,
  ProductQuery,
  ProductSort,
  ProductView,
  RegisterInput,
  Role,
  StaffOrderView,
  Subcategory,
  SubcategoryInput,
  User,
  UserRecord,
} from './types.ts'

export interface Hasher {
  hash(password: string): Promise<string>
  verify(password: string, hash: string): Promise<boolean>
}

export interface GearServiceOptions {
  store: Store
  today: () => string
  now: () => string
  id: () => string
  hasher: Hasher
}

export type GearService = ReturnType<typeof createGearService>

export function toPublicUser({ passwordHash: _, ...user }: UserRecord): User {
  return user
}

export function orderPhase(order: Order, today: string): OrderPhase {
  if (order.status !== 'booked') return order.status
  if (today < order.start) return 'upcoming'
  return today > order.end ? 'overdue' : 'active'
}

const slugify = (name: string): string =>
  name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'item'

function uniqueSlug(name: string, table: Table<{ id: string; slug: string }>): string {
  const taken = new Set(table.list().map((row) => row.slug))
  const base = slugify(name)
  let slug = base
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`
  return slug
}

function found<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new GearError('not_found', `We could not find that ${what}.`)
  return value
}

const REFERENCE_CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

export function createGearService({ store, today, now, id, hasher }: GearServiceOptions) {
  // Verified against when the email is unknown, so both failures take as long.
  const dummyHash = hasher.hash('not-a-real-password')

  function requireUser(actor: User | null): UserRecord {
    const user = actor && store.users.get(actor.id)
    if (!user) throw new GearError('unauthenticated', 'Sign in to continue.')
    return user
  }
  function requireStaff(actor: User | null): void {
    if (requireUser(actor).role !== 'staff') throw new GearError('forbidden', 'Only shop staff can do that.')
  }

  function checkPeriod(period: Period): Period {
    const { start, end } = parse(periodSchema, period)
    const fields: Record<string, string> = {}
    if (start < today()) fields.start = 'Pick a start date of today or later.'
    else if (end > addDays(today(), MAX_DAYS_AHEAD)) fields.end = `Pick dates within the next ${MAX_DAYS_AHEAD} days.`
    const message = Object.values(fields)[0]
    if (message) throw new GearError('validation', message, fields)
    return { start, end }
  }

  /** Units out per product for each day of the range. */
  function bookedPerDay(from: string, days: number): Map<string, number[]> {
    const out = new Map<string, number[]>()
    const current = today()
    for (const order of store.orders.booked()) {
      // Overdue gear has not come back, so it is still out today.
      const end = order.end < current ? current : order.end
      const first = Math.max(0, daysInclusive(from, order.start) - 1)
      const last = Math.min(days - 1, daysInclusive(from, end) - 1)
      for (const line of order.lines) {
        let perDay = out.get(line.productId)
        if (!perDay) out.set(line.productId, (perDay = new Array<number>(days).fill(0)))
        for (let i = first; i <= last; i++) perDay[i]! += line.quantity
      }
    }
    return out
  }

  /** Free units = capacity minus the peak daily quantity out. */
  function freeUnits(period: Period | undefined): (product: Product) => number {
    const start = period?.start ?? today()
    const booked = bookedPerDay(start, daysInclusive(start, period?.end ?? start))
    return (product) => Math.max(0, product.capacity - Math.max(0, ...(booked.get(product.id) ?? [])))
  }

  function viewer(period?: Period): (product: Product) => ProductView {
    const categories = new Map(store.categories.list().map((c) => [c.id, c]))
    const subcategories = new Map(store.subcategories.list().map((s) => [s.id, s]))
    const free = freeUnits(period)
    return (product) => {
      const subcategory = found(subcategories.get(product.subcategoryId), 'subcategory')
      const category = found(categories.get(subcategory.categoryId), 'category')
      return { ...product, category, subcategory, available: free(product) }
    }
  }

  const orderView = (order: Order): OrderView => ({ ...order, phase: orderPhase(order, today()) })

  function staffOrderView(order: Order): StaffOrderView {
    const { id, email, firstName, lastName, phone } = found(store.users.get(order.userId), 'customer')
    return { ...orderView(order), customer: { id, email, firstName, lastName, phone } }
  }

  const newestFirst = (a: Order, b: Order) => b.createdAt.localeCompare(a.createdAt)

  function newReference(): string {
    const taken = new Set(store.orders.list().map((o) => o.reference))
    let reference: string
    do {
      reference = 'AG-'
      for (let i = 0; i < 5; i++) reference += REFERENCE_CHARS[Math.floor(Math.random() * REFERENCE_CHARS.length)]
    } while (taken.has(reference))
    return reference
  }

  async function addUser(input: RegisterInput, role: Role): Promise<User> {
    const { password, ...details } = parse(registerSchema, input)
    const passwordHash = await hasher.hash(password)
    return store.transaction(() => {
      if (store.users.byEmail(details.email)) {
        const message = 'That email already has an account. Sign in instead.'
        throw new GearError('conflict', message, { email: message })
      }
      const user: UserRecord = { id: id(), ...details, role, createdAt: now(), passwordHash }
      store.users.insert(user)
      return toPublicUser(user)
    })
  }

  function productFields(input: ProductInput): ProductInput {
    const data = parse(productInputSchema, input)
    if (!store.subcategories.get(data.subcategoryId)) {
      const message = 'Choose a subcategory from the list.'
      throw new GearError('validation', message, { subcategoryId: message })
    }
    return data
  }

  function subcategoryFields(input: SubcategoryInput): SubcategoryInput {
    const data = parse(subcategoryInputSchema, input)
    if (!store.categories.get(data.categoryId)) {
      const message = 'Choose a category from the list.'
      throw new GearError('validation', message, { categoryId: message })
    }
    return data
  }

  return {
    register: (input: RegisterInput): Promise<User> => addUser(input, 'customer'),

    /** Trusted setup only (server start, browser demo data). Returns the existing account if the email is taken. */
    async ensureAccount(input: RegisterInput, role: Role): Promise<User> {
      const existing = store.users.byEmail(input.email.trim().toLowerCase())
      return existing ? toPublicUser(existing) : addUser(input, role)
    },

    async login(input: LoginInput): Promise<User> {
      const { email, password } = parse(loginSchema, input)
      const user = store.users.byEmail(email)
      const ok = await hasher.verify(password, user?.passwordHash ?? (await dummyHash))
      if (!user || !ok) {
        throw new GearError('unauthenticated', 'That email and password do not match. Check both and try again.')
      }
      return toPublicUser(user)
    },

    userById(userId: string): User | null {
      const user = store.users.get(userId)
      return user ? toPublicUser(user) : null
    },

    categories(): CategoryTree[] {
      const subcategories = store.subcategories.list()
      return store.categories.list().map((c) => ({ ...c, subcategories: subcategories.filter((s) => s.categoryId === c.id) }))
    },

    products(query: ProductQuery = {}): ProductList {
      const { q, category, subcategory, brands, minRate, maxRate, start, end, quantity, sort = 'popular' } = parse(
        productQuerySchema,
        query,
      )
      // A lone start or end date is a half-filled search form, so it is ignored.
      const period = start && end ? checkPeriod({ start, end }) : undefined
      const terms = q?.toLowerCase().split(/\s+/).filter(Boolean) ?? []
      const needed = quantity ?? (period ? 1 : 0)

      const matches = store.products
        .list()
        .map(viewer(period))
        .filter((p) => {
          if (category && p.category.slug !== category) return false
          if (subcategory && p.subcategory.slug !== subcategory) return false
          if (p.available < needed) return false
          const haystack = [p.name, p.brand, p.description, p.category.name, p.subcategory.name].join(' ').toLowerCase()
          return terms.every((term) => haystack.includes(term))
        })

      const counts = new Map<string, number>()
      for (const p of matches) counts.set(p.brand, (counts.get(p.brand) ?? 0) + 1)
      const rates = matches.map((p) => p.dailyRate)
      const facets = {
        brands: [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name)),
        minRate: rates.length ? Math.min(...rates) : 0,
        maxRate: rates.length ? Math.max(...rates) : 0,
      }

      const items = matches.filter(
        (p) =>
          (!brands?.length || brands.includes(p.brand)) &&
          (minRate === undefined || p.dailyRate >= minRate) &&
          (maxRate === undefined || p.dailyRate <= maxRate),
      )

      const rented = new Map<string, number>()
      if (sort === 'popular') {
        for (const order of store.orders.list()) {
          if (order.status === 'cancelled') continue
          for (const line of order.lines) rented.set(line.productId, (rented.get(line.productId) ?? 0) + line.quantity)
        }
      }
      const compare: Record<ProductSort, (a: ProductView, b: ProductView) => number> = {
        popular: (a, b) => (rented.get(b.id) ?? 0) - (rented.get(a.id) ?? 0),
        newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
        'price-asc': (a, b) => a.dailyRate - b.dailyRate,
        'price-desc': (a, b) => b.dailyRate - a.dailyRate,
      }
      items.sort((a, b) => compare[sort](a, b) || a.name.localeCompare(b.name))

      return { items, total: items.length, facets }
    },

    product(slug: string, period?: Period): ProductView {
      const checked = period && checkPeriod(period)
      const product = found(store.products.bySlug(slug), 'product')
      return viewer(checked)(product)
    },

    availability(productId: string, from: string, days: number): DayAvailability[] {
      const fields: Record<string, string> = {}
      if (!isDate(from)) fields.from = 'Pick a valid date.'
      if (!Number.isInteger(days) || days < 1 || days > MAX_AVAILABILITY_DAYS) {
        fields.days = `Ask for 1 to ${MAX_AVAILABILITY_DAYS} days.`
      }
      const message = Object.values(fields)[0]
      if (message) throw new GearError('validation', message, fields)
      const product = found(store.products.get(productId), 'product')
      const booked = bookedPerDay(from, days).get(productId)
      return Array.from({ length: days }, (_, i) => ({
        date: addDays(from, i),
        available: Math.max(0, product.capacity - (booked?.[i] ?? 0)),
      }))
    },

    createOrder(actor: User | null, input: CreateOrderInput): OrderView {
      const user = requireUser(actor)
      const { items, ...dates } = parse(createOrderSchema, input)
      const period = checkPeriod(dates)
      const wanted = new Map<string, number>()
      for (const item of items) wanted.set(item.productId, (wanted.get(item.productId) ?? 0) + item.quantity)

      return store.transaction(() => {
        const free = freeUnits(period)
        const lines: OrderLine[] = [...wanted].map(([productId, quantity]) => {
          const product = store.products.get(productId)
          if (!product) {
            throw new GearError('not_found', 'Something in your bag is no longer offered. Remove it and try again.')
          }
          const available = free(product)
          if (quantity > available) {
            throw new GearError(
              'out_of_stock',
              available === 0
                ? `${product.name} is fully booked for those dates. Pick other dates or remove it.`
                : `Only ${available} of ${product.name} free for those dates. Lower the quantity or pick other dates.`,
            )
          }
          const { name: productName, shape, colors, dailyRate } = product
          return { productId, productName, shape, colors, dailyRate, quantity }
        })
        const days = daysInclusive(period.start, period.end)
        const order: Order = {
          id: id(),
          reference: newReference(),
          userId: user.id,
          ...period,
          lines,
          days,
          total: lines.reduce((sum, l) => sum + l.dailyRate * l.quantity, 0) * days,
          status: 'booked',
          createdAt: now(),
        }
        store.orders.insert(order)
        return orderView(order)
      })
    },

    orders(actor: User | null): OrderView[] {
      return store.orders.byUser(requireUser(actor).id).sort(newestFirst).map(orderView)
    },

    cancelOrder(actor: User | null, orderId: string): OrderView {
      const user = requireUser(actor)
      return store.transaction(() => {
        const order = store.orders.get(orderId)
        // Someone else's order looks the same as a missing one.
        const own = found(order?.userId === user.id ? order : undefined, 'rental')
        if (orderPhase(own, today()) !== 'upcoming') {
          throw new GearError('conflict', 'Only rentals that have not started can be cancelled. Contact the shop.')
        }
        const cancelled: Order = { ...own, status: 'cancelled' }
        store.orders.update(cancelled)
        return orderView(cancelled)
      })
    },

    staff: {
      orders(actor: User | null): StaffOrderView[] {
        requireStaff(actor)
        return store.orders.list().sort(newestFirst).map(staffOrderView)
      },

      returnOrder(actor: User | null, orderId: string): StaffOrderView {
        requireStaff(actor)
        return store.transaction(() => {
          const order = found(store.orders.get(orderId), 'rental')
          const phase = orderPhase(order, today())
          if (phase !== 'active' && phase !== 'overdue') {
            throw new GearError('conflict', 'Only gear that is out or overdue can be marked returned.')
          }
          const returned: Order = { ...order, status: 'returned' }
          store.orders.update(returned)
          return staffOrderView(returned)
        })
      },

      createProduct(actor: User | null, input: ProductInput): ProductView {
        requireStaff(actor)
        return store.transaction(() => {
          const data = productFields(input)
          const product: Product = { id: id(), slug: uniqueSlug(data.name, store.products), createdAt: now(), ...data }
          store.products.insert(product)
          return viewer()(product)
        })
      },

      updateProduct(actor: User | null, productId: string, input: ProductInput): ProductView {
        requireStaff(actor)
        return store.transaction(() => {
          const existing = found(store.products.get(productId), 'product')
          const product: Product = { ...existing, ...productFields(input) }
          store.products.update(product)
          return viewer()(product)
        })
      },

      deleteProduct(actor: User | null, productId: string): void {
        requireStaff(actor)
        store.transaction(() => {
          found(store.products.get(productId), 'product')
          if (store.orders.booked().some((o) => o.lines.some((l) => l.productId === productId))) {
            throw new GearError(
              'conflict',
              'This product has open rentals. Wait until they are returned, or set its units to 0 to stop new bookings.',
            )
          }
          store.products.remove(productId)
        })
      },

      createCategory(actor: User | null, input: CategoryInput): Category {
        requireStaff(actor)
        return store.transaction(() => {
          const data = parse(categoryInputSchema, input)
          const category: Category = { id: id(), slug: uniqueSlug(data.name, store.categories), ...data }
          store.categories.insert(category)
          return category
        })
      },

      updateCategory(actor: User | null, categoryId: string, input: CategoryInput): Category {
        requireStaff(actor)
        return store.transaction(() => {
          const existing = found(store.categories.get(categoryId), 'category')
          const category: Category = { ...existing, ...parse(categoryInputSchema, input) }
          store.categories.update(category)
          return category
        })
      },

      deleteCategory(actor: User | null, categoryId: string): void {
        requireStaff(actor)
        store.transaction(() => {
          found(store.categories.get(categoryId), 'category')
          if (store.subcategories.list().some((s) => s.categoryId === categoryId)) {
            throw new GearError('conflict', 'This category still has subcategories. Delete or move them first.')
          }
          store.categories.remove(categoryId)
        })
      },

      createSubcategory(actor: User | null, input: SubcategoryInput): Subcategory {
        requireStaff(actor)
        return store.transaction(() => {
          const data = subcategoryFields(input)
          const subcategory: Subcategory = { id: id(), slug: uniqueSlug(data.name, store.subcategories), ...data }
          store.subcategories.insert(subcategory)
          return subcategory
        })
      },

      updateSubcategory(actor: User | null, subcategoryId: string, input: SubcategoryInput): Subcategory {
        requireStaff(actor)
        return store.transaction(() => {
          const existing = found(store.subcategories.get(subcategoryId), 'subcategory')
          const subcategory: Subcategory = { ...existing, ...subcategoryFields(input) }
          store.subcategories.update(subcategory)
          return subcategory
        })
      },

      deleteSubcategory(actor: User | null, subcategoryId: string): void {
        requireStaff(actor)
        store.transaction(() => {
          found(store.subcategories.get(subcategoryId), 'subcategory')
          if (store.products.list().some((p) => p.subcategoryId === subcategoryId)) {
            throw new GearError('conflict', 'This subcategory still has products. Delete or move them first.')
          }
          store.subcategories.remove(subcategoryId)
        })
      },
    },
  }
}
