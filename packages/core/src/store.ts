import type { Category, Order, Product, Subcategory, UserRecord } from './types.ts'

export interface Table<T extends { id: string }> {
  get(id: string): T | undefined
  /** In insertion order. */
  list(): T[]
  /** Throws if the id or another unique key is taken. */
  insert(value: T): void
  /** Throws if the id does not exist. */
  update(value: T): void
  remove(id: string): void
}

/** Synchronous on purpose: check-then-book inside `transaction` cannot race. */
export interface Store {
  users: Table<UserRecord> & { byEmail(email: string): UserRecord | undefined }
  categories: Table<Category>
  subcategories: Table<Subcategory>
  products: Table<Product> & { bySlug(slug: string): Product | undefined }
  orders: Table<Order> & {
    byUser(userId: string): Order[]
    /** Orders with status `booked`, the only ones that hold stock. */
    booked(): Order[]
  }
  /** Commits when `fn` returns, rolls everything back when it throws. */
  transaction<T>(fn: () => T): T
}

export interface Snapshot {
  /** 2 since shop content became bilingual; older snapshots are thrown away and reseeded. */
  version: 2
  users: UserRecord[]
  categories: Category[]
  subcategories: Subcategory[]
  products: Product[]
  orders: Order[]
}

/** Rows are copied on the way in and out, so callers can never mutate stored state. */
class MemoryTable<T extends { id: string }> implements Table<T> {
  rows = new Map<string, T>()
  private readonly write: (fn: () => void) => void
  private readonly unique: (keyof T)[]

  constructor(write: (fn: () => void) => void, unique: (keyof T)[] = []) {
    this.write = write
    this.unique = unique
  }

  get(id: string): T | undefined {
    const row = this.rows.get(id)
    return row && structuredClone(row)
  }
  list(): T[] {
    return structuredClone([...this.rows.values()])
  }
  filter(test: (row: T) => boolean): T[] {
    return structuredClone([...this.rows.values()].filter(test))
  }
  insert(value: T): void {
    if (this.rows.has(value.id)) throw new Error(`Duplicate id ${value.id}`)
    this.set(value)
  }
  update(value: T): void {
    if (!this.rows.has(value.id)) throw new Error(`Unknown id ${value.id}`)
    this.set(value)
  }
  remove(id: string): void {
    if (this.rows.has(id)) this.write(() => void this.rows.delete(id))
  }
  private set(value: T): void {
    for (const key of this.unique) {
      for (const row of this.rows.values()) {
        if (row.id !== value.id && row[key] === value[key]) throw new Error(`Duplicate ${String(key)}`)
      }
    }
    this.write(() => void this.rows.set(value.id, structuredClone(value)))
  }
}

export class MemoryStore implements Store {
  private depth = 0
  private dirty = false
  private readonly onChange: (() => void) | undefined
  private readonly tables
  readonly users: Store['users']
  readonly categories: Store['categories']
  readonly subcategories: Store['subcategories']
  readonly products: Store['products']
  readonly orders: Store['orders']

  /** `onChange` runs once after each committed transaction or standalone write. */
  constructor(onChange?: () => void) {
    this.onChange = onChange
    const write = (fn: () => void) => this.transaction(() => {
      fn()
      this.dirty = true
    })
    const users = new MemoryTable<UserRecord>(write, ['email'])
    const categories = new MemoryTable<Category>(write, ['slug'])
    const subcategories = new MemoryTable<Subcategory>(write, ['slug'])
    const products = new MemoryTable<Product>(write, ['slug'])
    const orders = new MemoryTable<Order>(write, ['reference'])
    this.tables = { users, categories, subcategories, products, orders }
    this.users = Object.assign(users, { byEmail: (email: string) => users.filter((u) => u.email === email)[0] })
    this.categories = categories
    this.subcategories = subcategories
    this.products = Object.assign(products, { bySlug: (slug: string) => products.filter((p) => p.slug === slug)[0] })
    this.orders = Object.assign(orders, {
      byUser: (userId: string) => orders.filter((o) => o.userId === userId),
      booked: () => orders.filter((o) => o.status === 'booked'),
    })
  }

  static from(snapshot: Snapshot, onChange?: () => void): MemoryStore {
    const store = new MemoryStore(onChange)
    const { tables } = store
    const load = <T extends { id: string }>(table: MemoryTable<T>, rows: T[]) => {
      table.rows = new Map(rows.map((row) => [row.id, structuredClone(row)]))
    }
    load(tables.users, snapshot.users)
    load(tables.categories, snapshot.categories)
    load(tables.subcategories, snapshot.subcategories)
    load(tables.products, snapshot.products)
    load(tables.orders, snapshot.orders)
    return store
  }

  snapshot(): Snapshot {
    const { users, categories, subcategories, products, orders } = this.tables
    return {
      version: 2,
      users: users.list(),
      categories: categories.list(),
      subcategories: subcategories.list(),
      products: products.list(),
      orders: orders.list(),
    }
  }

  transaction<T>(fn: () => T): T {
    const tables: MemoryTable<{ id: string }>[] = Object.values(this.tables) as unknown as MemoryTable<{ id: string }>[]
    // Stored rows are never mutated in place, so copying the maps is enough to roll back.
    const before = tables.map((t) => new Map(t.rows))
    const wasDirty = this.dirty
    this.depth++
    let result: T
    try {
      result = fn()
    } catch (error) {
      tables.forEach((t, i) => (t.rows = before[i]!))
      this.dirty = wasDirty
      throw error
    } finally {
      this.depth--
    }
    if (this.depth === 0 && this.dirty) {
      this.dirty = false
      this.onChange?.()
    }
    return result
  }
}
