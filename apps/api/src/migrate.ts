import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import { seedCatalogue, type Localized, type Product } from '@anytimegear/core'

/** Kept in `PRAGMA user_version`. 1: shop content is stored as `{"en":…,"ro":…}` JSON. */
export const SCHEMA_VERSION = 1

type Row = Record<string, string>

/** The seed's Romanian when `english` is still the seeded English text; otherwise English in both languages. */
const wrap = (english: string, seeded: Localized | undefined): Localized =>
  seeded?.en === english ? seeded : { en: english, ro: english }

/** Version 0 stored one language as plain text. */
function translateContent(db: DatabaseSync): void {
  const { categories, subcategories, products } = seedCatalogue()
  const seededProducts = new Map(products.map((p) => [p.id, p]))
  const rows = (sql: string) => db.prepare(sql).all() as Row[]
  const run = (sql: string, ...params: SQLInputValue[]) => void db.prepare(sql).run(...params)

  for (const [table, seeded] of [['categories', categories], ['subcategories', subcategories]] as const) {
    const names = new Map(seeded.map((row) => [row.id, row.name]))
    for (const { id, name } of rows(`SELECT id, name FROM ${table}`)) {
      run(`UPDATE ${table} SET name = ? WHERE id = ?`, JSON.stringify(wrap(name!, names.get(id!))), id!)
    }
  }

  for (const row of rows('SELECT id, name, description, specs FROM products')) {
    const seed = seededProducts.get(row.id!)
    const old = JSON.parse(row.specs!) as { label: string; value: string }[]
    const specs: Product['specs'] = old.map(({ label, value }) => {
      const match = seed?.specs.find((s) => s.label.en === label)
      return { label: wrap(label, match?.label), value: wrap(value, match?.value) }
    })
    run(
      'UPDATE products SET name = ?, description = ?, specs = ? WHERE id = ?',
      JSON.stringify(wrap(row.name!, seed?.name)),
      JSON.stringify(wrap(row.description!, seed?.description)),
      JSON.stringify(specs),
      row.id!,
    )
  }

  for (const { rowid, product_id, product_name } of rows('SELECT rowid, product_id, product_name FROM order_lines')) {
    const name = wrap(product_name!, seededProducts.get(product_id!)?.name)
    run('UPDATE order_lines SET product_name = ? WHERE rowid = ?', JSON.stringify(name), rowid!)
  }
}

/** Brings a database up to date, all or nothing. A new, empty one only gets the version number. */
export function migrate(db: DatabaseSync): void {
  db.exec('BEGIN IMMEDIATE')
  try {
    // Read inside the transaction, so two processes cannot both migrate.
    const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number }
    if (user_version < SCHEMA_VERSION) {
      translateContent(db)
      db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`)
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
