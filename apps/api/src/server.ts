import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { localToday, seedDemoOrders, seedStore, type RegisterInput } from '@anytimegear/core'
import { buildApp, createService } from './app.ts'
import { SqliteStore } from './sqlite-store.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
try {
  process.loadEnvFile(resolve(root, '.env'))
} catch {
  // No .env file: the environment is used as it is.
}

const env = process.env
const production = env.NODE_ENV === 'production'
const file = env.DATABASE_FILE || resolve(root, 'data/gear.db')
if (file !== ':memory:') mkdirSync(dirname(resolve(file)), { recursive: true })

const store = new SqliteStore(file)
seedStore(store)
const app = await buildApp({
  store,
  production,
  webOrigin: env.WEB_ORIGIN || undefined,
  webDist: resolve(root, '../web/dist'),
  logger: true,
  trustProxy: env.TRUST_PROXY === 'true',
})

const service = createService(store)
const account = (email: string, password: string, firstName: string): RegisterInput => ({
  email,
  password,
  firstName,
  lastName: 'Account',
  phone: '0000000000',
})

if (env.STAFF_EMAIL && env.STAFF_PASSWORD) {
  const user = await service.ensureAccount(account(env.STAFF_EMAIL, env.STAFF_PASSWORD, 'Staff'), 'staff')
  if (user.role !== 'staff') app.log.warn('STAFF_EMAIL belongs to a customer account; no staff account was created.')
} else if (production) {
  app.log.warn('No staff account configured. Set STAFF_EMAIL and STAFF_PASSWORD and restart to manage the shop.')
} else {
  await service.ensureAccount(account('staff@demo.test', 'Demo-pass1', 'Staff'), 'staff')
  const customer = await service.ensureAccount(account('customer@demo.test', 'Demo-pass1', 'Customer'), 'customer')
  store.transaction(() => {
    if (store.orders.list().length > 0) return
    for (const order of seedDemoOrders(localToday(), customer.id, store.products.list())) store.orders.insert(order)
  })
  app.log.info('Demo accounts ready: customer@demo.test and staff@demo.test.')
}

async function shutdown(): Promise<void> {
  await app.close()
  store.close()
  process.exit(0)
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)

await app.listen({ port: Number(env.PORT || 3001), host: env.HOST || '127.0.0.1' })
