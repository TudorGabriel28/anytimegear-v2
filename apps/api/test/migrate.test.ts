import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { seedCatalogue } from '@anytimegear/core'
import { afterAll, describe, expect, it } from 'vitest'
import { SqliteStore } from '../src/sqlite-store.ts'

// The tables that hold text, as the English-only version created them (user_version 0).
const OLD_SCHEMA = `
  CREATE TABLE users (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, first_name TEXT NOT NULL, last_name TEXT NOT NULL,
    phone TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('customer','staff')),
    created_at TEXT NOT NULL, password_hash TEXT NOT NULL
  );
  CREATE TABLE categories (id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, line TEXT NOT NULL);
  CREATE TABLE subcategories (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories(id)
  );
  CREATE TABLE products (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, brand TEXT NOT NULL,
    description TEXT NOT NULL, specs TEXT NOT NULL, daily_rate INTEGER NOT NULL,
    replacement_value INTEGER NOT NULL, capacity INTEGER NOT NULL CHECK (capacity >= 0),
    subcategory_id TEXT NOT NULL REFERENCES subcategories(id), shape TEXT NOT NULL,
    colors TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE orders (
    id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL REFERENCES users(id),
    start_date TEXT NOT NULL, end_date TEXT NOT NULL, days INTEGER NOT NULL, total INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('booked','returned','cancelled')), created_at TEXT NOT NULL
  );
  CREATE TABLE order_lines (
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, position INTEGER NOT NULL,
    product_id TEXT NOT NULL, product_name TEXT NOT NULL, shape TEXT NOT NULL, colors TEXT NOT NULL,
    daily_rate INTEGER NOT NULL, quantity INTEGER NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (order_id, position)
  );
`

const dir = mkdtempSync(join(tmpdir(), 'gear-migrate-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

function oldDatabase(file: string) {
  const { categories, subcategories, products } = seedCatalogue()
  const db = new DatabaseSync(file)
  db.exec(OLD_SCHEMA)
  const insert = (table: string, ...values: (string | number)[]) =>
    db.prepare(`INSERT INTO ${table} VALUES (${values.map(() => '?').join(', ')})`).run(...values)
  for (const c of categories) insert('categories', c.id, c.slug, c.name.en, c.line)
  for (const s of subcategories) insert('subcategories', s.id, s.slug, s.name.en, s.categoryId)
  insert('categories', 'own', 'ice', 'Ice', 'sky')
  const seeded = products[0]!
  const row = (id: string, name: string, description: string, specs: { label: string; value: string }[]) =>
    insert('products', id, id, name, 'B', description, JSON.stringify(specs), 1, 1, 1, seeded.subcategoryId, 'kayak', '["#000000","#ffffff"]', 'now')
  const specs = seeded.specs.map((s) => ({ label: s.label.en, value: s.value.en }))
  // A seeded product whose description and first value staff have edited since.
  row(seeded.id, seeded.name.en, 'Edited.', [{ label: specs[0]!.label, value: '5' }, ...specs.slice(1)])
  row('own', 'Own thing', 'Made by staff.', [{ label: 'Size', value: '7' }])
  insert('users', 'u', 'a@b.co', 'A', 'B', '1', 'customer', 'now', 'x')
  insert('orders', 'o', 'AG-AAAAA', 'u', '2026-03-10', '2026-03-10', 1, 2, 'booked', 'now')
  insert('order_lines', 'o', 0, seeded.id, seeded.name.en, 'kayak', '["#000000","#ffffff"]', 1, 1)
  insert('order_lines', 'o', 1, 'gone', 'Old thing', 'kayak', '["#000000","#ffffff"]', 1, 1)
  return db
}

const version = (file: string) => {
  const db = new DatabaseSync(file)
  const row = db.prepare('PRAGMA user_version').get() as { user_version: number }
  db.close()
  return row.user_version
}

describe('migration', () => {
  it('wraps old text, borrowing the seed Romanian where the English is unchanged', () => {
    const file = join(dir, 'old.db')
    oldDatabase(file).close()
    const { categories, subcategories, products } = seedCatalogue()
    const seeded = products[0]!
    const same = (text: string) => ({ en: text, ro: text })

    for (let open = 0; open < 2; open++) {
      // The second round proves it runs only once.
      const store = new SqliteStore(file)
      expect(store.categories.list().slice(0, 5)).toEqual(categories)
      expect(store.categories.get('own')?.name).toEqual(same('Ice'))
      expect(store.subcategories.list()).toEqual(subcategories)
      const edited = store.products.get(seeded.id)!
      expect(edited.name).toEqual(seeded.name)
      expect(edited.description).toEqual(same('Edited.'))
      expect(edited.specs).toEqual([{ label: seeded.specs[0]!.label, value: same('5') }, ...seeded.specs.slice(1)])
      expect(store.products.get('own')).toMatchObject({
        name: same('Own thing'),
        specs: [{ label: same('Size'), value: same('7') }],
      })
      expect(store.orders.get('o')?.lines.map((l) => l.productName)).toEqual([seeded.name, same('Old thing')])
      store.close()
    }
    expect(version(file)).toBe(1)
  })

  it('changes nothing when it fails part way', () => {
    const file = join(dir, 'broken.db')
    const db = oldDatabase(file)
    db.exec("UPDATE products SET specs = 'not json' WHERE id = 'own'")
    db.close()
    expect(() => new SqliteStore(file)).toThrow()
    const after = new DatabaseSync(file)
    expect(after.prepare("SELECT name FROM categories WHERE id = 'own'").get()).toEqual({ name: 'Ice' })
    after.close()
    expect(version(file)).toBe(0)
  })

  it('marks a new database as current', () => {
    const file = join(dir, 'new.db')
    new SqliteStore(file).close()
    expect(version(file)).toBe(1)
  })
})
