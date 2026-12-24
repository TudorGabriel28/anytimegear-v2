import {
  createGearService, GearError, localToday, MemoryStore, seedDemoOrders, seedStore,
  type GearApi, type GearService, type Hasher, type Snapshot, type User,
} from '@anytimegear/core'
import { queryClient } from './queries.ts'

const DB_KEY = 'anytimegear.db.v1'
const SESSION_KEY = 'anytimegear.session.v1'
const DEMO_PASSWORD = 'Demo-pass1'
const ITERATIONS = 100_000

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
const unhex = (text: string) => Uint8Array.from(text.match(/../g) ?? [], (b) => parseInt(b, 16))

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)))
}

const hasher: Hasher = {
  async hash(password) {
    const salt = crypto.getRandomValues(new Uint8Array(16))
    return `${ITERATIONS}$${hex(salt)}$${await derive(password, salt, ITERATIONS)}`
  },
  async verify(password, stored) {
    const [iterations, salt, hash] = stored.split('$')
    if (!iterations || !salt || !hash) return false
    return (await derive(password, unhex(salt), Number(iterations))) === hash
  },
}

/** localStorage that keeps working (for this visit) when the browser blocks or fills it. */
const memory = new Map<string, string>()
const storage = {
  get(key: string): string | null {
    if (memory.has(key)) return memory.get(key)!
    try { return localStorage.getItem(key) } catch { return null }
  },
  set(key: string, value: string | null) {
    try {
      if (value === null) localStorage.removeItem(key)
      else localStorage.setItem(key, value)
      memory.delete(key)
    } catch {
      if (value === null) memory.delete(key)
      else memory.set(key, value)
    }
  },
}

function readSnapshot(raw: string): Snapshot | null {
  try {
    const data = JSON.parse(raw) as Partial<Snapshot> | null
    const tables = [data?.users, data?.categories, data?.subcategories, data?.products, data?.orders]
    const sound = data?.version === 1
      && tables.every((t) => Array.isArray(t) && t.every((row) => typeof (row as { id?: unknown } | null)?.id === 'string'))
      && data.users!.length > 0
    return sound ? (data as Snapshot) : null
  } catch {
    return null
  }
}

interface Db { raw: string; store: MemoryStore; service: GearService }

const build = (store: MemoryStore): GearService =>
  createGearService({ store, hasher, today: () => localToday(), now: () => new Date().toISOString(), id: () => crypto.randomUUID() })

function open(snapshot: Snapshot, raw: string): Db {
  const db = { raw } as Db
  db.store = MemoryStore.from(snapshot, () => {
    db.raw = JSON.stringify(db.store.snapshot())
    storage.set(DB_KEY, db.raw)
  })
  db.service = build(db.store)
  return db
}

/** A fresh demo shop: catalogue, two accounts and some rentals around today. */
async function seed(): Promise<Db> {
  const store = new MemoryStore()
  seedStore(store)
  const service = build(store)
  const person = { password: DEMO_PASSWORD, phone: '+10000000000', lastName: 'Demo' }
  const customer = await service.ensureAccount({ ...person, email: 'customer@demo.test', firstName: 'Casey' }, 'customer')
  await service.ensureAccount({ ...person, email: 'staff@demo.test', firstName: 'Sam' }, 'staff')
  for (const order of seedDemoOrders(localToday(), customer.id, store.products.list())) store.orders.insert(order)
  const snapshot = store.snapshot()
  const raw = JSON.stringify(snapshot)
  storage.set(DB_KEY, raw)
  return open(snapshot, raw)
}

export function createLocalApi(): GearApi {
  let db: Db | null = null
  let seeding: Promise<Db> | null = null

  /** The current database, reloaded if another tab has written since we last looked. */
  async function current(): Promise<Db> {
    const raw = storage.get(DB_KEY)
    if (db && raw === db.raw) return db
    const snapshot = raw ? readSnapshot(raw) : null
    if (raw && snapshot) return (db = open(snapshot, raw))
    // Nothing saved yet, or it is unreadable: start over.
    seeding ??= seed().finally(() => { seeding = null })
    return (db = await seeding)
  }

  window.addEventListener('storage', (e) => {
    if (e.key === DB_KEY || e.key === SESSION_KEY || e.key === null) void queryClient.invalidateQueries()
  })

  async function call<T>(run: (service: GearService, actor: User | null) => T | Promise<T>): Promise<T> {
    try {
      const { service } = await current()
      const id = storage.get(SESSION_KEY)
      return await run(service, id ? service.userById(id) : null)
    } catch (error) {
      if (error instanceof GearError) throw error
      console.error(error)
      throw new GearError('internal', 'Something went wrong in the demo shop. Reload the page and try again.')
    }
  }

  const signedIn = (user: User): User => {
    storage.set(SESSION_KEY, user.id)
    return user
  }

  return {
    me: () => call((_, actor) => actor),
    register: (input) => call(async (s) => signedIn(await s.register(input))),
    login: (input) => call(async (s) => signedIn(await s.login(input))),
    logout: () => call(() => storage.set(SESSION_KEY, null)),
    categories: () => call((s) => s.categories()),
    products: (query) => call((s) => s.products(query)),
    product: (slug, period) => call((s) => s.product(slug, period)),
    availability: (productId, from, days) => call((s) => s.availability(productId, from, days)),
    createOrder: (input) => call((s, a) => s.createOrder(a, input)),
    orders: () => call((s, a) => s.orders(a)),
    cancelOrder: (id) => call((s, a) => s.cancelOrder(a, id)),
    staff: {
      orders: () => call((s, a) => s.staff.orders(a)),
      returnOrder: (id) => call((s, a) => s.staff.returnOrder(a, id)),
      createProduct: (input) => call((s, a) => s.staff.createProduct(a, input)),
      updateProduct: (id, input) => call((s, a) => s.staff.updateProduct(a, id, input)),
      deleteProduct: (id) => call((s, a) => s.staff.deleteProduct(a, id)),
      createCategory: (input) => call((s, a) => s.staff.createCategory(a, input)),
      updateCategory: (id, input) => call((s, a) => s.staff.updateCategory(a, id, input)),
      deleteCategory: (id) => call((s, a) => s.staff.deleteCategory(a, id)),
      createSubcategory: (input) => call((s, a) => s.staff.createSubcategory(a, input)),
      updateSubcategory: (id, input) => call((s, a) => s.staff.updateSubcategory(a, id, input)),
      deleteSubcategory: (id) => call((s, a) => s.staff.deleteSubcategory(a, id)),
    },
  }
}
