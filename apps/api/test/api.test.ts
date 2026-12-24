import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { seedStore, type ProductInput } from '@anytimegear/core'
import type { FastifyInstance, InjectOptions } from 'fastify'
import { afterEach, describe, expect, it } from 'vitest'
import { buildApp, createService, SESSION_COOKIE, type AppOptions } from '../src/app.ts'
import { SqliteStore } from '../src/sqlite-store.ts'

const TODAY = '2026-03-10'
const password = 'Secret-pass1'
const person = (email: string) => ({ email, password, firstName: 'Ada', lastName: 'Lane', phone: '0712345678' })

let app: FastifyInstance
afterEach(() => app.close())

async function start(options: Partial<AppOptions> = {}) {
  const store = new SqliteStore(':memory:')
  seedStore(store)
  await createService(store).ensureAccount(person('staff@example.com'), 'staff')
  app = await buildApp({ store, today: () => TODAY, rateLimit: { global: 1000, auth: 1000 }, ...options })
  return store
}

async function signIn(email: string, register = false) {
  const response = await app.inject({
    method: 'POST',
    url: register ? '/api/auth/register' : '/api/auth/login',
    payload: register ? person(email) : { email, password },
  })
  const cookie = response.cookies.find((c) => c.name === SESSION_COOKIE)!
  return { response, cookie, cookies: { [SESSION_COOKIE]: cookie.value } }
}

const json = async (options: InjectOptions | string) => {
  const response = await app.inject(options)
  return { status: response.statusCode, body: response.body ? response.json() : undefined }
}

describe('auth', () => {
  it('registers, reads the session, logs out', async () => {
    const store = await start()
    expect(await json('/api/me')).toEqual({ status: 200, body: null })
    const { response, cookie, cookies } = await signIn('ada@example.com', true)
    expect(response.statusCode).toBe(201)
    expect(response.json()).not.toHaveProperty('passwordHash')
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Lax', path: '/', maxAge: 604800 })
    expect(cookie.secure).toBeFalsy()
    expect(store.sessions.get(cookie.value)).toBeUndefined() // only the hash is stored
    expect(store.users.byEmail('ada@example.com')?.passwordHash).toMatch(/^scrypt\$/)
    expect((await json({ url: '/api/me', cookies })).body).toMatchObject({ email: 'ada@example.com' })

    const out = await app.inject({ method: 'POST', url: '/api/auth/logout', cookies, headers: { 'content-type': 'application/json' } })
    expect(out.statusCode).toBe(204)
    expect((await json({ url: '/api/me', cookies })).body).toBeNull()
  })

  it('marks the cookie secure in production', async () => {
    await start({ production: true })
    expect((await signIn('staff@example.com')).cookie.secure).toBe(true)
  })

  it('returns errors in the shared shape', async () => {
    await start()
    const bad = await json({ method: 'POST', url: '/api/auth/register', payload: { email: 'x' } })
    expect(bad.status).toBe(400)
    expect(bad.body).toMatchObject({ code: 'validation', message: { key: expect.any(String) }, fields: { email: { key: 'email.invalid' } } })
    const wrong = await json({ method: 'POST', url: '/api/auth/login', payload: { email: 'a@b.co', password: 'x' } })
    expect(wrong).toMatchObject({ status: 401, body: { code: 'unauthenticated' } })
    const broken = await json({ method: 'POST', url: '/api/auth/login', payload: '{', headers: { 'content-type': 'application/json' } })
    expect(broken).toMatchObject({ status: 400, body: { code: 'validation', message: { key: 'badRequest' } } })
    expect(await json('/api/products/%')).toMatchObject({ status: 400, body: { message: { key: 'badRequest' } } })
    expect(await json('/api/nope')).toMatchObject({ status: 404, body: { code: 'not_found', message: { key: 'nothingHere' } } })
  })

  it('rate limits auth more tightly than the rest', async () => {
    await start({ rateLimit: { global: 100, auth: 2 } })
    const login = () => json({ method: 'POST', url: '/api/auth/login', payload: { email: 'a@b.co', password: 'x' } })
    await login()
    await login()
    expect(await login()).toMatchObject({ status: 429, body: { code: 'forbidden', message: { key: 'tooManyRequests' } } })
    expect((await json('/api/health')).status).toBe(200)
  })
})

describe('origin check', () => {
  const logout = (origin: string) => json({ method: 'POST', url: '/api/auth/logout', headers: { origin, host: 'shop.test' } })

  it('blocks other sites and allows its own, the configured and the dev origin', async () => {
    await start({ webOrigin: 'https://web.test' })
    expect(await logout('https://evil.test')).toMatchObject({ status: 403, body: { code: 'forbidden', message: { key: 'crossSite' } } })
    expect((await logout('null')).status).toBe(403)
    for (const origin of ['http://shop.test', 'https://web.test', 'http://localhost:5173']) {
      expect((await logout(origin)).status).toBe(204)
    }
  })

  it('does not allow the dev origin in production', async () => {
    await start({ production: true })
    expect((await logout('http://localhost:5173')).status).toBe(403)
  })
})

describe('shop', () => {
  it('searches with query parameters', async () => {
    await start()
    const list = await json('/api/products?category=water&brand=Okapo&brand=Drumlin&sort=price-asc&start=2026-03-12&end=2026-03-13&q=')
    expect(list.status).toBe(200)
    expect(list.body.items.map((p: { dailyRate: number }) => p.dailyRate)).toEqual([2500, 3000, 3500, 4000, 4000, 6000])
    expect((await json('/api/products?minRate=abc')).body).toMatchObject({ code: 'validation', fields: { minRate: { key: 'price.number' } } })
    const slug = list.body.items[0].slug
    const product = await json(`/api/products/${slug}?start=2026-03-12&end=2026-03-13`)
    expect(product.body).toMatchObject({ slug, available: 8 })
    const days = await json(`/api/products/${product.body.id}/availability?from=${TODAY}&days=3`)
    expect(days.body).toHaveLength(3)
    expect((await json(`/api/products/${product.body.id}/availability`)).status).toBe(400)
    expect((await json('/api/categories')).body).toHaveLength(5)
  })

  it('checks out, refuses overbooking and cancels', async () => {
    const store = await start()
    const { cookies } = await signIn('ada@example.com', true)
    const product = store.products.list()[0]!
    const payload = { start: '2026-03-12', end: '2026-03-13', items: [{ productId: product.id, quantity: product.capacity }] }
    const post = () => json({ method: 'POST', url: '/api/orders', cookies, payload })

    expect((await json({ method: 'POST', url: '/api/orders', payload })).status).toBe(401)
    const order = await post()
    expect(order).toMatchObject({ status: 201, body: { phase: 'upcoming', days: 2 } })
    expect(await post()).toMatchObject({ status: 409, body: { code: 'out_of_stock' } })
    expect((await json({ url: '/api/orders', cookies })).body).toHaveLength(1)
    const cancelled = await json({ method: 'POST', url: `/api/orders/${order.body.id}/cancel`, cookies })
    expect(cancelled).toMatchObject({ status: 200, body: { phase: 'cancelled' } })
    expect((await post()).status).toBe(201)
  })

  it('keeps staff routes to staff', async () => {
    const store = await start()
    const customer = (await signIn('ada@example.com', true)).cookies
    const staff = (await signIn('staff@example.com')).cookies
    const routes: [InjectOptions['method'], string][] = [
      ['GET', 'orders'],
      ['POST', 'orders/x/return'],
      ['POST', 'products'],
      ['PUT', 'products/x'],
      ['DELETE', 'products/x'],
      ['POST', 'categories'],
      ['PUT', 'categories/x'],
      ['DELETE', 'categories/x'],
      ['POST', 'subcategories'],
      ['PUT', 'subcategories/x'],
      ['DELETE', 'subcategories/x'],
    ]
    for (const [method, path] of routes) {
      const url = `/api/staff/${path}`
      expect((await json({ method: method!, url })).status, `${method} ${url}`).toBe(401)
      expect((await json({ method: method!, url, cookies: customer })).status, `${method} ${url}`).toBe(403)
    }

    const category = await json({ method: 'POST', url: '/api/staff/categories', cookies: staff, payload: { name: { en: 'Ice', ro: 'Gheață' }, line: 'sky' } })
    expect(category).toMatchObject({ status: 201, body: { slug: 'ice' } })
    const { id: _id, slug: _slug, createdAt: _at, ...input } = store.products.list()[0]!
    const payload: ProductInput = { ...input, name: { en: 'New thing', ro: 'Lucru nou' } }
    const created = await json({ method: 'POST', url: '/api/staff/products', cookies: staff, payload })
    expect(created.status).toBe(201)
    const url = `/api/staff/products/${created.body.id}`
    expect((await json({ method: 'PUT', url, cookies: staff, payload: { ...payload, capacity: 1 } })).body.available).toBe(1)
    expect((await json({ method: 'DELETE', url, cookies: staff })).status).toBe(204)
    expect((await json({ url: '/api/staff/orders', cookies: staff })).body).toEqual([])
  })
})

describe('web app', () => {
  it('serves the build with an SPA fallback', async () => {
    const dist = mkdtempSync(join(tmpdir(), 'gear-dist-'))
    writeFileSync(join(dist, 'index.html'), '<!doctype html><title>shell</title>')
    try {
      await start({ webDist: dist })
      for (const url of ['/', '/gear/some-product?start=x']) {
        const page = await app.inject(url)
        expect(page.statusCode).toBe(200)
        expect(page.body).toContain('shell')
        expect(page.headers['content-security-policy']).toContain("worker-src 'self' blob:")
      }
      expect((await json('/api/unknown')).status).toBe(404)
    } finally {
      await app.close()
      rmSync(dist, { recursive: true, force: true })
    }
  })
})
