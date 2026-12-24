import { MemoryStore, seedCatalogue, seedStore, type Order, type Store, type UserRecord } from '@anytimegear/core'
import { describe, expect, it } from 'vitest'
import { SqliteStore } from '../src/sqlite-store.ts'

const user: UserRecord = {
  id: 'u1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lane',
  phone: '0712345678',
  role: 'customer',
  createdAt: '2026-03-01T00:00:00.000Z',
  passwordHash: 'x',
}
const order: Order = {
  id: 'o1',
  reference: 'AG-AAAAA',
  userId: 'u1',
  start: '2026-03-10',
  end: '2026-03-11',
  days: 2,
  total: 1200,
  status: 'booked',
  createdAt: '2026-03-01T00:00:00.000Z',
  lines: [
    { productId: 'b', productName: { en: 'B', ro: 'Bîtă' }, shape: 'kayak', colors: ['#000000', '#ffffff'], dailyRate: 100, quantity: 2 },
    { productId: 'a', productName: { en: 'A', ro: 'Ață' }, shape: 'tent', colors: ['#111111', '#222222'], dailyRate: 400, quantity: 1 },
  ],
}

const stores: [string, () => Store][] = [
  ['MemoryStore', () => new MemoryStore()],
  ['SqliteStore', () => new SqliteStore(':memory:')],
]

describe.each(stores)('%s contract', (_, create) => {
  const seeded = () => {
    const store = create()
    seedStore(store)
    store.users.insert(user)
    store.orders.insert(order)
    return store
  }

  it('round-trips every entity in insertion order', () => {
    const store = seeded()
    const { categories, subcategories, products } = seedCatalogue()
    expect(store.categories.list()).toEqual(categories)
    expect(store.subcategories.list()).toEqual(subcategories)
    expect(store.products.list()).toEqual(products)
    expect(store.products.bySlug(products[3]!.slug)).toEqual(products[3])
    expect(store.users.byEmail(user.email)).toEqual(user)
    expect(store.users.get('nobody')).toBeUndefined()
    expect(store.orders.get('o1')).toEqual(order)
    expect(store.orders.byUser('u1')).toEqual([order])
    expect(store.orders.byUser('u2')).toEqual([])
    expect(seedStore(store)).toBe(false)
  })

  it('updates, removes and filters by status', () => {
    const store = seeded()
    store.orders.update({ ...order, status: 'returned', lines: order.lines.slice(1) })
    expect(store.orders.booked()).toEqual([])
    expect(store.orders.get('o1')?.lines).toEqual(order.lines.slice(1))
    const product = store.products.list()[0]!
    store.products.update({ ...product, name: { en: 'Renamed', ro: 'Redenumit' } })
    expect(store.products.list()[0]?.name).toEqual({ en: 'Renamed', ro: 'Redenumit' })
    store.products.remove(product.id)
    expect(store.products.get(product.id)).toBeUndefined()
    expect(() => store.products.update(product)).toThrow()
  })

  it('rejects duplicate ids and unique keys', () => {
    const store = seeded()
    expect(() => store.users.insert({ ...user, id: 'u2' })).toThrow()
    expect(() => store.users.insert({ ...user, email: 'b@example.com' })).toThrow()
    expect(() => store.orders.insert({ ...order, id: 'o2' })).toThrow()
  })

  it('rolls a failed transaction back, and only the failed part when nested', () => {
    const store = seeded()
    expect(() =>
      store.transaction(() => {
        store.orders.insert({ ...order, id: 'o2', reference: 'AG-BBBBB' })
        throw new Error('boom')
      }),
    ).toThrow('boom')
    expect(store.orders.list()).toHaveLength(1)

    store.transaction(() => {
      store.users.insert({ ...user, id: 'u2', email: 'b@example.com' })
      expect(() =>
        store.transaction(() => {
          store.users.insert({ ...user, id: 'u3', email: 'c@example.com' })
          throw new Error('inner')
        }),
      ).toThrow('inner')
    })
    expect(store.users.list().map((u) => u.id)).toEqual(['u1', 'u2'])
  })
})
