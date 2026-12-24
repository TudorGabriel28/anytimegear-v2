import { MemoryStore, createGearService, seedStore, type ProductInput, type Store, type User } from '../src/index.ts'

export const TODAY = '2026-03-10'

/** Plain-text stand-in so tests do not pay for a real KDF. */
export const hasher = {
  hash: async (password: string) => `#${password}`,
  verify: async (password: string, hash: string) => hash === `#${password}`,
}

export const account = (email: string) => ({
  email,
  password: 'Secret-pass1',
  firstName: 'Ada',
  lastName: 'Lane',
  phone: '+40 712 345-678',
})

/** The same text in both languages, for content the tests make up. */
export const both = (text: string) => ({ en: text, ro: text })

export async function setup(store: Store = new MemoryStore()) {
  seedStore(store)
  const clock = { today: TODAY }
  let n = 0
  const service = createGearService({
    store,
    today: () => clock.today,
    now: () => `${clock.today}T12:00:00.${String(n).padStart(3, '0')}Z`,
    id: () => `id-${++n}`,
    hasher,
  })
  const customer: User = await service.register(account('ada@example.com'))
  const other: User = await service.register(account('bo@example.com'))
  const staff: User = await service.ensureAccount(account('staff@example.com'), 'staff')

  const category = store.categories.list()[0]!
  const subcategory = store.subcategories.list()[0]!
  const input: ProductInput = {
    name: both('Test ball'),
    brand: 'Testco',
    description: both('A ball for tests.'),
    specs: [],
    dailyRate: 500,
    replacementValue: 2000,
    capacity: 5,
    subcategoryId: subcategory.id,
    shape: 'basketball',
    colors: ['#ff0000', '#00ff00'],
  }
  const product = service.staff.createProduct(staff, input)
  const book = (start: string, end: string, quantity: number, actor = customer) =>
    service.createOrder(actor, { start, end, items: [{ productId: product.id, quantity }] })
  const free = (from: string, days = 1) => service.availability(product.id, from, days).map((d) => d.available)

  return { store, clock, service, customer, other, staff, category, subcategory, product, input, book, free }
}
