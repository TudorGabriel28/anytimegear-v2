import { describe, expect, it, vi } from 'vitest'
import { GearError, MemoryStore, seedCatalogue, seedDemoOrders, orderPhase, type ErrorCode } from '../src/index.ts'
import { TODAY, account, both, setup } from './helpers.ts'

function fails(run: () => unknown, code: ErrorCode): GearError {
  try {
    run()
  } catch (error) {
    expect(error).toBeInstanceOf(GearError)
    expect((error as GearError).code).toBe(code)
    return error as GearError
  }
  throw new Error(`Expected ${code}`)
}

describe('availability', () => {
  it('uses the peak day, not the sum of bookings', async () => {
    const { book, free, service, product } = await setup()
    book('2026-03-12', '2026-03-13', 3)
    book('2026-03-14', '2026-03-15', 3) // adjacent, never out at the same time
    expect(free('2026-03-11', 6)).toEqual([5, 2, 2, 2, 2, 5])
    expect(service.product(product.slug, { start: '2026-03-12', end: '2026-03-15' }).available).toBe(2)
    expect(book('2026-03-12', '2026-03-15', 2).lines[0]?.quantity).toBe(2)
  })

  it('treats both end dates as inclusive', async () => {
    const { book } = await setup()
    book('2026-03-12', '2026-03-13', 5)
    fails(() => book('2026-03-13', '2026-03-14', 1), 'out_of_stock')
    expect(book('2026-03-14', '2026-03-14', 5).days).toBe(1)
  })

  it('keeps overdue gear out through today only', async () => {
    const { book, free, clock } = await setup()
    book('2026-03-10', '2026-03-11', 4)
    clock.today = '2026-03-15'
    expect(free('2026-03-15', 2)).toEqual([1, 5])
    fails(() => book('2026-03-15', '2026-03-16', 2), 'out_of_stock')
  })

  it('clamps at zero when capacity drops below what is booked', async () => {
    const { book, free, service, staff, product, input } = await setup()
    book('2026-03-12', '2026-03-12', 4)
    service.staff.updateProduct(staff, product.id, { ...input, capacity: 1 })
    expect(free('2026-03-12')).toEqual([0])
  })

  it('limits how many days can be asked for', async () => {
    const { free } = await setup()
    fails(() => free('2026-03-12', 121), 'validation')
    fails(() => free('nonsense', 1), 'validation')
    expect(free('2026-03-12', 120)).toHaveLength(120)
  })
})

describe('checkout', () => {
  it('merges repeated items and charges every day', async () => {
    const { service, customer, product } = await setup()
    const item = { productId: product.id, quantity: 2 }
    const order = service.createOrder(customer, { start: '2026-03-13', end: '2026-03-15', items: [item, item] })
    expect(order.lines).toHaveLength(1)
    expect(order.lines[0]).toMatchObject({ quantity: 4, productName: both('Test ball'), dailyRate: 500 })
    expect(order).toMatchObject({ days: 3, total: 500 * 4 * 3, phase: 'upcoming' })
    expect(order.reference).toMatch(/^AG-[0-9A-Z]{5}$/)
    fails(() => service.createOrder(customer, { start: '2026-03-13', end: '2026-03-15', items: [item, item] }), 'out_of_stock')
  })

  it('books nothing when any line is short, and says which', async () => {
    const { service, customer, product, store } = await setup()
    const other = store.products.list()[0]!
    const error = fails(
      () =>
        service.createOrder(customer, {
          start: '2026-03-13',
          end: '2026-03-14',
          items: [
            { productId: other.id, quantity: 1 },
            { productId: product.id, quantity: 6 },
          ],
        }),
      'out_of_stock',
    )
    expect(error.ref).toEqual({ key: 'stock.short', params: { product: both('Test ball'), count: 5 } })
    expect(error.message).toContain('Only 5 of Test ball')
    expect(store.orders.list()).toEqual([])
  })

  it('rolls back writes and stays quiet when a transaction throws', () => {
    const onChange = vi.fn()
    const store = new MemoryStore(onChange)
    const category = seedCatalogue().categories[0]!
    expect(() =>
      store.transaction(() => {
        store.categories.insert(category)
        throw new Error('boom')
      }),
    ).toThrow('boom')
    expect(store.categories.list()).toEqual([])
    expect(onChange).not.toHaveBeenCalled()
    store.transaction(() => {
      store.categories.insert(category)
      store.categories.update({ ...category, name: both('Renamed') })
    })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(MemoryStore.from(store.snapshot()).snapshot()).toEqual(store.snapshot())
  })

  it('requires a signed-in user and sensible dates', async () => {
    const { service, product, book } = await setup()
    const items = [{ productId: product.id, quantity: 1 }]
    fails(() => service.createOrder(null, { start: TODAY, end: TODAY, items }), 'unauthenticated')
    expect(fails(() => book('2026-03-09', '2026-03-10', 1), 'validation').fields).toHaveProperty('start')
    fails(() => book('2026-03-12', '2026-03-11', 1), 'validation')
    fails(() => book('2026-03-12', '2026-05-11', 1), 'validation') // 61 days
    fails(() => book('2027-03-10', '2027-03-11', 1), 'validation')
    fails(() => book('2026-02-30', '2026-03-12', 1), 'validation')
    expect(fails(() => book(TODAY, TODAY, 0), 'validation').fields).toHaveProperty('items.0.quantity')
    expect(book('2026-03-12', '2026-05-10', 1).days).toBe(60)
  })
})

describe('order lifecycle', () => {
  it('derives the phase from status and date', async () => {
    const { book } = await setup()
    const order = book('2026-03-12', '2026-03-13', 1)
    expect(orderPhase(order, '2026-03-11')).toBe('upcoming')
    expect(orderPhase(order, '2026-03-12')).toBe('active')
    expect(orderPhase(order, '2026-03-13')).toBe('active')
    expect(orderPhase(order, '2026-03-14')).toBe('overdue')
    expect(orderPhase({ ...order, status: 'returned' }, '2026-03-14')).toBe('returned')
  })

  it('cancels only your own upcoming rentals', async () => {
    const { service, customer, other, staff, book, free, clock } = await setup()
    const upcoming = book('2026-03-12', '2026-03-13', 5)
    fails(() => service.cancelOrder(other, upcoming.id), 'not_found')
    fails(() => service.cancelOrder(staff, upcoming.id), 'not_found')
    fails(() => service.cancelOrder(null, upcoming.id), 'unauthenticated')
    expect(service.cancelOrder(customer, upcoming.id).phase).toBe('cancelled')
    expect(free('2026-03-12')).toEqual([5])
    fails(() => service.cancelOrder(customer, upcoming.id), 'conflict')
    const started = book(TODAY, TODAY, 1)
    fails(() => service.cancelOrder(customer, started.id), 'conflict')
    clock.today = '2026-03-20'
    fails(() => service.cancelOrder(customer, started.id), 'conflict')
  })

  it('returns only gear that is out, and frees it at once', async () => {
    const { service, staff, book, free, clock } = await setup()
    const order = book('2026-03-12', '2026-03-20', 5)
    fails(() => service.staff.returnOrder(staff, order.id), 'conflict')
    clock.today = '2026-03-14'
    expect(service.staff.returnOrder(staff, order.id)).toMatchObject({ phase: 'returned', customer: { email: 'ada@example.com' } })
    expect(free('2026-03-14', 3)).toEqual([5, 5, 5])
    fails(() => service.staff.returnOrder(staff, order.id), 'conflict')
    const late = book('2026-03-14', '2026-03-14', 1)
    clock.today = '2026-03-18'
    expect(service.staff.returnOrder(staff, late.id).phase).toBe('returned')
  })

  it('lists only your own orders', async () => {
    const { service, customer, other, book } = await setup()
    book('2026-03-12', '2026-03-12', 1)
    expect(service.orders(customer)).toHaveLength(1)
    expect(service.orders(other)).toEqual([])
  })
})

describe('staff', () => {
  it('guards every staff method', async () => {
    const { service, customer, product, category, subcategory, input } = await setup()
    const { staff } = service
    const calls: Record<keyof typeof staff, (actor: typeof customer | null) => unknown> = {
      orders: (a) => staff.orders(a),
      returnOrder: (a) => staff.returnOrder(a, 'x'),
      createProduct: (a) => staff.createProduct(a, input),
      updateProduct: (a) => staff.updateProduct(a, product.id, input),
      deleteProduct: (a) => staff.deleteProduct(a, product.id),
      createCategory: (a) => staff.createCategory(a, { name: both('X'), line: 'red' }),
      updateCategory: (a) => staff.updateCategory(a, category.id, { name: both('X'), line: 'red' }),
      deleteCategory: (a) => staff.deleteCategory(a, category.id),
      createSubcategory: (a) => staff.createSubcategory(a, { name: both('X'), categoryId: category.id }),
      updateSubcategory: (a) => staff.updateSubcategory(a, subcategory.id, { name: both('X'), categoryId: category.id }),
      deleteSubcategory: (a) => staff.deleteSubcategory(a, subcategory.id),
    }
    expect(Object.keys(calls).sort()).toEqual(Object.keys(staff).sort())
    for (const call of Object.values(calls)) {
      fails(() => call(null), 'unauthenticated')
      fails(() => call(customer), 'forbidden')
      // A forged role on the actor is ignored: the stored one decides.
      fails(() => call({ ...customer, role: 'staff' }), 'forbidden')
    }
  })

  it('protects things that are still in use', async () => {
    const { service, staff, product, category, subcategory, book, input } = await setup()
    fails(() => service.staff.deleteCategory(staff, category.id), 'conflict')
    fails(() => service.staff.deleteSubcategory(staff, subcategory.id), 'conflict')
    const order = book('2026-03-12', '2026-03-12', 1)
    fails(() => service.staff.deleteProduct(staff, product.id), 'conflict')
    expect(fails(() => service.staff.createProduct(staff, { ...input, subcategoryId: 'nope' }), 'validation').fields).toHaveProperty('subcategoryId')
    const customer = service.staff.orders(staff)[0]!.customer
    service.cancelOrder(service.userById(customer.id), order.id)
    service.staff.deleteProduct(staff, product.id)
    fails(() => service.product(product.slug), 'not_found')
  })

  it('makes unique slugs and keeps them on rename', async () => {
    const { service, staff, input, product } = await setup()
    expect(product.slug).toBe('test-ball')
    expect(service.staff.createProduct(staff, input).slug).toBe('test-ball-2')
    expect(service.staff.updateProduct(staff, product.id, { ...input, name: both('Other') }).slug).toBe('test-ball')
    const category = service.staff.createCategory(staff, { name: both('Court'), line: 'red' })
    expect(category.slug).toBe('court-2')
    service.staff.deleteCategory(staff, category.id)
  })
})

describe('accounts', () => {
  it('normalises input and never exposes the hash', async () => {
    const { service } = await setup()
    const user = await service.register({ ...account('x@example.com'), email: '  New@Example.COM ' })
    expect(user).toMatchObject({ email: 'new@example.com', phone: '+40712345678', role: 'customer' })
    expect(user).not.toHaveProperty('passwordHash')
    expect(await service.login({ email: 'NEW@example.com', password: 'Secret-pass1' })).toEqual(user)
  })

  it('reports duplicates on the email field and weak input per field', async () => {
    const { service } = await setup()
    await expect(service.register(account('ADA@example.com'))).rejects.toMatchObject({
      code: 'conflict',
      fields: { email: { key: 'email.taken' } },
    })
    await expect(
      service.register({ email: 'nope', password: 'weak', firstName: ' ', lastName: 'L', phone: '12' }),
    ).rejects.toMatchObject({
      code: 'validation',
      fields: {
        email: { key: 'email.invalid' },
        password: { key: 'password.tooShort' },
        firstName: { key: 'firstName.required' },
        phone: { key: 'phone.invalid' },
      },
    })
  })

  it('fails login the same way for unknown email and wrong password', async () => {
    const { service } = await setup()
    const wrong = await service.login({ email: 'ada@example.com', password: 'x' }).catch((e: GearError) => e.toBody())
    const unknown = await service.login({ email: 'who@example.com', password: 'x' }).catch((e: GearError) => e.toBody())
    expect(wrong).toEqual(unknown)
    expect(wrong).toMatchObject({ code: 'unauthenticated' })
  })
})

describe('catalogue', () => {
  it('seeds a sensible catalogue', () => {
    const { categories, subcategories, products } = seedCatalogue()
    expect(categories).toHaveLength(5)
    expect(products).toHaveLength(36)
    expect(new Set(products.map((p) => p.slug)).size).toBe(36)
    for (const sub of subcategories) {
      const count = products.filter((p) => p.subcategoryId === sub.id).length
      expect(count).toBeGreaterThanOrEqual(2)
      expect(count).toBeLessThanOrEqual(4)
    }
    for (const p of products) expect(p.specs.every((s) => s.label && s.value)).toBe(true)
  })

  it('makes demo orders in every phase without overbooking', async () => {
    const { store, customer, service } = await setup()
    const products = seedCatalogue().products
    for (const order of seedDemoOrders(TODAY, customer.id, products)) store.orders.insert(order)
    const orders = service.orders(customer)
    expect(new Set(orders.map((o) => o.phase))).toEqual(new Set(['upcoming', 'active', 'overdue', 'returned', 'cancelled']))
    for (const p of products) {
      for (let i = 0; i < 40; i++) {
        const out = store.orders
          .booked()
          .filter((o) => o.start <= addDay(i) && o.end >= addDay(i))
          .flatMap((o) => o.lines)
          .reduce((sum, l) => sum + (l.productId === p.id ? l.quantity : 0), 0)
        expect(out).toBeLessThanOrEqual(p.capacity)
      }
    }
  })

  it('searches text across names and categories', async () => {
    const { service } = await setup()
    expect(service.products({ q: 'snow helmet' }).total).toBe(2)
    expect(service.products({ q: 'WATER kayak' }).total).toBe(3)
    expect(service.products({ category: 'wheels' }).items.every((p) => p.category.slug === 'wheels')).toBe(true)
    expect(service.products({ subcategory: 'tents' }).total).toBe(3)
    expect(service.products({ q: 'zzz' })).toEqual({ items: [], total: 0, facets: { brands: [], minRate: 0, maxRate: 0 } })
  })

  it('keeps facets independent of brand and price filters', async () => {
    const { service } = await setup()
    const all = service.products({ category: 'water' })
    const narrowed = service.products({ category: 'water', brands: ['Okapo'], maxRate: 4000 })
    expect(narrowed.items.map((p) => p.name.en)).toEqual(['Okapo Cove sit-on-top kayak'])
    expect(narrowed.facets).toEqual(all.facets)
  })

  it('hides sold-out gear only when dates or a quantity are given', async () => {
    const { service, book } = await setup()
    book(TODAY, TODAY, 5)
    const q = 'test ball'
    expect(service.products({ q }).items[0]?.available).toBe(0)
    expect(service.products({ q, start: TODAY, end: TODAY }).total).toBe(0)
    expect(service.products({ q, quantity: 1 }).total).toBe(0)
    expect(service.products({ q, start: '2026-03-11', end: '2026-03-12', quantity: 5 }).total).toBe(1)
    expect(service.products({ q, start: '2026-03-11', end: '2026-03-12', quantity: 6 }).total).toBe(0)
  })

  it('sorts by popularity, price and age', async () => {
    const { service, book, product, staff, customer } = await setup()
    book('2026-03-12', '2026-03-12', 3)
    expect(service.products().items[0]?.id).toBe(product.id)
    const cancelled = book('2026-03-15', '2026-03-15', 1)
    service.cancelOrder(customer, cancelled.id)
    expect(service.staff.orders(staff)).toHaveLength(2)
    const rates = service.products({ sort: 'price-asc' }).items.map((p) => p.dailyRate)
    expect(rates).toEqual([...rates].sort((a, b) => a - b))
    expect(service.products({ sort: 'price-desc' }).items[0]?.dailyRate).toBe(Math.max(...rates))
    expect(service.products({ sort: 'newest' }).items[0]?.name.en).toBe('Quillet Pocket cruiser')
  })
})

const addDay = (n: number) => new Date(Date.parse(TODAY) + n * 86_400_000).toISOString().slice(0, 10)
