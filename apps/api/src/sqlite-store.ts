import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite'
import type { Category, Order, OrderLine, Product, Store, Subcategory, Table, UserRecord } from '@anytimegear/core'
import { migrate } from './migrate.ts'

export interface Session {
  userId: string
  /** ISO timestamp. */
  expiresAt: string
}
export interface SessionTable {
  create(tokenHash: string, session: Session): void
  get(tokenHash: string): Session | undefined
  delete(tokenHash: string): void
  deleteExpired(now: string): void
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, first_name TEXT NOT NULL, last_name TEXT NOT NULL,
    phone TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('customer','staff')),
    created_at TEXT NOT NULL, password_hash TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, line TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS subcategories (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories(id)
  );
  CREATE INDEX IF NOT EXISTS subcategories_category ON subcategories(category_id);
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, brand TEXT NOT NULL,
    description TEXT NOT NULL, specs TEXT NOT NULL, daily_rate INTEGER NOT NULL,
    replacement_value INTEGER NOT NULL, capacity INTEGER NOT NULL CHECK (capacity >= 0),
    subcategory_id TEXT NOT NULL REFERENCES subcategories(id), shape TEXT NOT NULL,
    colors TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS products_subcategory ON products(subcategory_id);
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL REFERENCES users(id),
    start_date TEXT NOT NULL, end_date TEXT NOT NULL, days INTEGER NOT NULL, total INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('booked','returned','cancelled')), created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id);
  CREATE INDEX IF NOT EXISTS orders_status ON orders(status);
  -- product_id has no foreign key: lines are snapshots that outlive the product.
  CREATE TABLE IF NOT EXISTS order_lines (
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, position INTEGER NOT NULL,
    product_id TEXT NOT NULL, product_name TEXT NOT NULL, shape TEXT NOT NULL, colors TEXT NOT NULL,
    daily_rate INTEGER NOT NULL, quantity INTEGER NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (order_id, position)
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
  );
`

type Row = Record<string, unknown>
/** Maps object keys to column names. */
type Columns<T> = [keyof T & string, string][]

class SqliteTable<T extends { id: string }> implements Table<T> {
  private readonly statements = new Map<string, StatementSync>()
  protected readonly db: DatabaseSync
  private readonly table: string
  private readonly columns: Columns<T>
  private readonly json: Set<string>

  constructor(db: DatabaseSync, table: string, columns: Columns<T>, json: (keyof T & string)[] = []) {
    this.db = db
    this.table = table
    this.columns = columns
    this.json = new Set(json)
  }

  protected prepare(sql: string): StatementSync {
    let statement = this.statements.get(sql)
    if (!statement) this.statements.set(sql, (statement = this.db.prepare(sql)))
    return statement
  }

  protected select(where = '', ...params: SQLInputValue[]): T[] {
    const rows = this.prepare(`SELECT * FROM ${this.table} ${where} ORDER BY rowid`).all(...params) as Row[]
    return rows.map((row) => this.fromRow(row))
  }

  protected fromRow(row: Row): T {
    const entries = this.columns.map(([key, column]) => [
      key,
      this.json.has(key) ? (JSON.parse(row[column] as string) as unknown) : row[column],
    ])
    return Object.fromEntries(entries) as T
  }

  private values(value: T): SQLInputValue[] {
    return this.columns.map(([key]) => (this.json.has(key) ? JSON.stringify(value[key]) : (value[key] as SQLInputValue)))
  }

  get(id: string): T | undefined {
    return this.select('WHERE id = ?', id)[0]
  }
  list(): T[] {
    return this.select()
  }
  insert(value: T): void {
    const names = this.columns.map(([, column]) => column)
    this.prepare(`INSERT INTO ${this.table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`).run(
      ...this.values(value),
    )
  }
  update(value: T): void {
    const sets = this.columns.map(([, column]) => `${column} = ?`).join(', ')
    const { changes } = this.prepare(`UPDATE ${this.table} SET ${sets} WHERE id = ?`).run(...this.values(value), value.id)
    if (Number(changes) === 0) throw new Error(`Unknown id ${value.id}`)
  }
  remove(id: string): void {
    this.prepare(`DELETE FROM ${this.table} WHERE id = ?`).run(id)
  }
}

type OrderRow = Omit<Order, 'lines'>

/** Orders and their lines, read and written together. */
type Orders = Store['orders']

class SqliteOrders implements Orders {
  private readonly head: SqliteOrderHead
  private readonly db: DatabaseSync
  private readonly atomic: <T>(fn: () => T) => T

  constructor(db: DatabaseSync, atomic: <T>(fn: () => T) => T) {
    this.db = db
    this.atomic = atomic
    this.head = new SqliteOrderHead(db, 'orders', [
      ['id', 'id'],
      ['reference', 'reference'],
      ['userId', 'user_id'],
      ['start', 'start_date'],
      ['end', 'end_date'],
      ['days', 'days'],
      ['total', 'total'],
      ['status', 'status'],
      ['createdAt', 'created_at'],
    ])
  }

  private withLines(where = '', ...params: SQLInputValue[]): Order[] {
    const rows = this.db
      .prepare(`SELECT * FROM order_lines WHERE order_id IN (SELECT id FROM orders ${where}) ORDER BY order_id, position`)
      .all(...params) as Row[]
    const lines = new Map<string, OrderLine[]>()
    for (const row of rows) {
      const orderId = row.order_id as string
      let list = lines.get(orderId)
      if (!list) lines.set(orderId, (list = []))
      list.push({
        productId: row.product_id as string,
        productName: JSON.parse(row.product_name as string) as OrderLine['productName'],
        shape: row.shape as OrderLine['shape'],
        colors: JSON.parse(row.colors as string) as OrderLine['colors'],
        dailyRate: row.daily_rate as number,
        quantity: row.quantity as number,
      })
    }
    return this.head.where(where, ...params).map((o) => ({ ...o, lines: lines.get(o.id) ?? [] }))
  }

  get(id: string): Order | undefined {
    return this.withLines('WHERE id = ?', id)[0]
  }
  list(): Order[] {
    return this.withLines()
  }
  byUser(userId: string): Order[] {
    return this.withLines('WHERE user_id = ?', userId)
  }
  booked(): Order[] {
    return this.withLines("WHERE status = 'booked'")
  }
  insert(order: Order): void {
    this.atomic(() => {
      this.head.insert(order)
      this.writeLines(order)
    })
  }
  update(order: Order): void {
    this.atomic(() => {
      this.head.update(order)
      this.db.prepare('DELETE FROM order_lines WHERE order_id = ?').run(order.id)
      this.writeLines(order)
    })
  }
  remove(id: string): void {
    this.head.remove(id)
  }

  private writeLines(order: Order): void {
    const insert = this.db.prepare('INSERT INTO order_lines VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    order.lines.forEach((l, i) =>
      insert.run(
        order.id,
        i,
        l.productId,
        JSON.stringify(l.productName),
        l.shape,
        JSON.stringify(l.colors),
        l.dailyRate,
        l.quantity,
      ),
    )
  }
}

class SqliteOrderHead extends SqliteTable<OrderRow> {
  where(clause: string, ...params: SQLInputValue[]): OrderRow[] {
    return this.select(clause, ...params)
  }
}

class SqliteUsers extends SqliteTable<UserRecord> {
  byEmail(email: string): UserRecord | undefined {
    return this.select('WHERE email = ?', email)[0]
  }
}

class SqliteProducts extends SqliteTable<Product> {
  bySlug(slug: string): Product | undefined {
    return this.select('WHERE slug = ?', slug)[0]
  }
}

export class SqliteStore implements Store {
  private readonly db: DatabaseSync
  private depth = 0
  readonly users: Store['users']
  readonly categories: Store['categories']
  readonly subcategories: Store['subcategories']
  readonly products: Store['products']
  readonly orders: Store['orders']
  readonly sessions: SessionTable

  /** `file` may be `:memory:`. */
  constructor(file: string) {
    const db = new DatabaseSync(file)
    this.db = db
    db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;')
    try {
      db.exec(SCHEMA)
      migrate(db)
    } catch (error) {
      db.close()
      throw error
    }

    this.users = new SqliteUsers(db, 'users', [
      ['id', 'id'],
      ['email', 'email'],
      ['firstName', 'first_name'],
      ['lastName', 'last_name'],
      ['phone', 'phone'],
      ['role', 'role'],
      ['createdAt', 'created_at'],
      ['passwordHash', 'password_hash'],
    ])
    this.categories = new SqliteTable<Category>(db, 'categories', [
      ['id', 'id'],
      ['slug', 'slug'],
      ['name', 'name'],
      ['line', 'line'],
    ], ['name'])
    this.subcategories = new SqliteTable<Subcategory>(db, 'subcategories', [
      ['id', 'id'],
      ['slug', 'slug'],
      ['name', 'name'],
      ['categoryId', 'category_id'],
    ], ['name'])
    this.products = new SqliteProducts(
      db,
      'products',
      [
        ['id', 'id'],
        ['slug', 'slug'],
        ['name', 'name'],
        ['brand', 'brand'],
        ['description', 'description'],
        ['specs', 'specs'],
        ['dailyRate', 'daily_rate'],
        ['replacementValue', 'replacement_value'],
        ['capacity', 'capacity'],
        ['subcategoryId', 'subcategory_id'],
        ['shape', 'shape'],
        ['colors', 'colors'],
        ['createdAt', 'created_at'],
      ],
      ['name', 'description', 'specs', 'colors'],
    )
    this.orders = new SqliteOrders(db, (fn) => this.transaction(fn))
    this.sessions = {
      create: (tokenHash, { userId, expiresAt }) =>
        void db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(tokenHash, userId, expiresAt),
      get: (tokenHash) =>
        db.prepare('SELECT user_id AS userId, expires_at AS expiresAt FROM sessions WHERE token_hash = ?').get(tokenHash) as
          | Session
          | undefined,
      delete: (tokenHash) => void db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash),
      deleteExpired: (now) => void db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now),
    }
  }

  transaction<T>(fn: () => T): T {
    const name = `tx${this.depth}`
    const outer = this.depth === 0
    // IMMEDIATE takes the write lock before the stock check, even across processes.
    this.db.exec(outer ? 'BEGIN IMMEDIATE' : `SAVEPOINT ${name}`)
    this.depth++
    try {
      const result = fn()
      this.db.exec(outer ? 'COMMIT' : `RELEASE ${name}`)
      return result
    } catch (error) {
      this.db.exec(outer ? 'ROLLBACK' : `ROLLBACK TO ${name}; RELEASE ${name}`)
      throw error
    } finally {
      this.depth--
    }
  }

  close(): void {
    this.db.close()
  }
}
