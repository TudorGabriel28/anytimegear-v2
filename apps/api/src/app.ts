import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import fastifyCookie from '@fastify/cookie'
import fastifyHelmet from '@fastify/helmet'
import fastifyRateLimit from '@fastify/rate-limit'
import fastifyStatic from '@fastify/static'
import {
  GearError,
  createGearService,
  localToday,
  msg,
  type CategoryInput,
  type CreateOrderInput,
  type ErrorBody,
  type ErrorCode,
  type GearService,
  type Hasher,
  type LoginInput,
  type Period,
  type ProductInput,
  type ProductQuery,
  type RegisterInput,
  type SubcategoryInput,
  type User,
} from '@anytimegear/core'
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify'
import { scryptHasher } from './hasher.ts'
import type { SqliteStore } from './sqlite-store.ts'

export const SESSION_COOKIE = 'ag_session'
const SESSION_SECONDS = 7 * 24 * 60 * 60
const DEV_ORIGIN = 'http://localhost:5173'

export interface AppOptions {
  store: SqliteStore
  production?: boolean
  /** Extra origin allowed to send state-changing requests. */
  webOrigin?: string
  /** Built web app; served when the folder exists. */
  webDist?: string
  logger?: boolean
  /** Set behind a reverse proxy so rate limits see the real client address. */
  trustProxy?: boolean
  today?: () => string
  hasher?: Hasher
  /** Requests per minute. */
  rateLimit?: { global: number; auth: number }
}

export function createService(
  store: SqliteStore,
  { today = localToday, hasher = scryptHasher }: Pick<AppOptions, 'today' | 'hasher'> = {},
): GearService {
  return createGearService({ store, today, hasher, now: () => new Date().toISOString(), id: randomUUID })
}

const STATUS: Record<ErrorCode, number> = {
  validation: 400,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  out_of_stock: 409,
  internal: 500,
}

const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex')

type Query = Record<string, string | string[] | undefined>
const one = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value)
/** Empty parameters count as absent; junk becomes NaN and fails validation. */
const text = (query: Query, key: string): string | undefined => one(query[key]) || undefined
const number = (query: Query, key: string): number | undefined => {
  const value = text(query, key)
  return value === undefined ? undefined : Number(value)
}

function productQuery(query: Query): ProductQuery {
  const brands = [query.brand ?? []].flat().filter(Boolean)
  const parsed = {
    q: text(query, 'q'),
    category: text(query, 'category'),
    subcategory: text(query, 'subcategory'),
    brands: brands.length ? brands : undefined,
    minRate: number(query, 'minRate'),
    maxRate: number(query, 'maxRate'),
    start: text(query, 'start'),
    end: text(query, 'end'),
    quantity: number(query, 'quantity'),
    sort: text(query, 'sort') as ProductQuery['sort'],
  }
  return Object.fromEntries(Object.entries(parsed).filter(([, v]) => v !== undefined))
}

export async function buildApp(options: AppOptions): Promise<FastifyInstance> {
  const { store, production = false, webOrigin, webDist, rateLimit = { global: 300, auth: 10 } } = options
  const service = createService(store, options)
  const badRequest: ErrorBody = { code: 'validation', message: msg('badRequest') }
  const app = Fastify({
    logger: options.logger ?? false,
    trustProxy: options.trustProxy ?? false,
    bodyLimit: 64 * 1024,
    // A malformed URL never reaches the error handler below.
    frameworkErrors: (_error, _request, reply) => void (reply as FastifyReply).code(400).send(badRequest),
  })

  const allowedOrigins = new Set([webOrigin, production ? undefined : DEV_ORIGIN].filter(Boolean).map((o) => new URL(o!).origin))

  // Bodiless POSTs (logout, cancel, return) may still arrive labelled as JSON.
  const parseJson = app.getDefaultJsonParser('error', 'error')
  app.removeContentTypeParser('application/json')
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (request, body, done) => {
    if (body === '') done(null, undefined)
    else parseJson(request, body as string, done)
  })

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof GearError) return reply.code(STATUS[error.code]).send(error.toBody())
    const status = (error as { statusCode?: number }).statusCode ?? 500
    let body: ErrorBody
    if (status === 429) body = { code: 'forbidden', message: msg('tooManyRequests') }
    else if (status >= 400 && status < 500) body = badRequest
    else {
      request.log.error(error)
      body = { code: 'internal', message: msg('internal') }
    }
    return reply.code(status >= 400 ? status : 500).send(body)
  })

  await app.register(fastifyHelmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        fontSrc: ["'self'", 'data:'],
        connectSrc: ["'self'", 'data:', 'blob:'],
        workerSrc: ["'self'", 'blob:'],
        // Would break plain-http self-hosting; HSTS already covers https deployments.
        upgradeInsecureRequests: null,
      },
    },
  })
  await app.register(fastifyRateLimit, {
    max: rateLimit.global,
    timeWindow: '1 minute',
    allowList: (request: FastifyRequest) => !request.url.startsWith('/api'),
  })
  await app.register(fastifyCookie)

  app.addHook('onRequest', async (request) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return
    const { origin, host } = request.headers
    if (origin === undefined) return
    const sameHost = URL.canParse(origin) && new URL(origin).host === host
    if (!sameHost && !allowedOrigins.has(origin)) {
      throw new GearError('forbidden', msg('crossSite'))
    }
  })

  app.addHook('onSend', async (request, reply) => {
    if (request.url.startsWith('/api')) reply.header('cache-control', 'no-store')
  })

  const tokenOf = (request: FastifyRequest) => request.cookies[SESSION_COOKIE]

  function actor(request: FastifyRequest): User | null {
    const token = tokenOf(request)
    if (!token) return null
    const session = store.sessions.get(sha256(token))
    if (!session || session.expiresAt <= new Date().toISOString()) return null
    return service.userById(session.userId)
  }

  const cookieOptions = { path: '/', httpOnly: true, sameSite: 'lax', secure: production } as const

  function endSession(request: FastifyRequest): void {
    const token = tokenOf(request)
    if (token) store.sessions.delete(sha256(token))
  }

  function startSession(request: FastifyRequest, reply: FastifyReply, user: User): User {
    endSession(request)
    const now = Date.now()
    store.sessions.deleteExpired(new Date(now).toISOString())
    const token = randomBytes(32).toString('base64url')
    store.sessions.create(sha256(token), { userId: user.id, expiresAt: new Date(now + SESSION_SECONDS * 1000).toISOString() })
    reply.setCookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_SECONDS })
    return user
  }

  type Id = { Params: { id: string } }
  const noContent = (reply: FastifyReply) => reply.code(204).send()
  // Bodies are passed through untyped; the service validates every input.
  const body = <T>(request: FastifyRequest): T => (request.body ?? {}) as T
  const authLimit = { config: { rateLimit: { max: rateLimit.auth, timeWindow: '1 minute' } } }

  await app.register(
    async (api) => {
      api.get('/health', async () => ({ ok: true }))

      api.get('/me', async (request, reply) => reply.type('application/json').send(JSON.stringify(actor(request))))
      api.post('/auth/register', authLimit, async (request, reply) =>
        startSession(request, reply.code(201), await service.register(body<RegisterInput>(request))),
      )
      api.post('/auth/login', authLimit, async (request, reply) =>
        startSession(request, reply, await service.login(body<LoginInput>(request))),
      )
      api.post('/auth/logout', authLimit, async (request, reply) => {
        endSession(request)
        reply.clearCookie(SESSION_COOKIE, cookieOptions)
        return noContent(reply)
      })

      api.get('/categories', async () => service.categories())
      api.get<{ Querystring: Query }>('/products', async (request) => service.products(productQuery(request.query)))
      api.get<{ Params: { key: string }; Querystring: Query }>('/products/:key', async (request) => {
        const start = text(request.query, 'start')
        const end = text(request.query, 'end')
        const period: Period | undefined = start && end ? { start, end } : undefined
        return service.product(request.params.key, period)
      })
      // Same parameter name as above, as the router requires; here it is the product id.
      api.get<{ Params: { key: string }; Querystring: Query }>('/products/:key/availability', async (request) =>
        service.availability(request.params.key, text(request.query, 'from') ?? '', number(request.query, 'days') ?? NaN),
      )

      api.get('/orders', async (request) => service.orders(actor(request)))
      api.post('/orders', async (request, reply) => {
        const order = service.createOrder(actor(request), body<CreateOrderInput>(request))
        return reply.code(201).send(order)
      })
      api.post<Id>('/orders/:id/cancel', async (request) => service.cancelOrder(actor(request), request.params.id))

      const { staff } = service
      api.get('/staff/orders', async (request) => staff.orders(actor(request)))
      api.post<Id>('/staff/orders/:id/return', async (request) => staff.returnOrder(actor(request), request.params.id))

      api.post('/staff/products', async (request, reply) =>
        reply.code(201).send(staff.createProduct(actor(request), body<ProductInput>(request))),
      )
      api.put<Id>('/staff/products/:id', async (request) =>
        staff.updateProduct(actor(request), request.params.id, body<ProductInput>(request)),
      )
      api.delete<Id>('/staff/products/:id', async (request, reply) => {
        staff.deleteProduct(actor(request), request.params.id)
        return noContent(reply)
      })

      api.post('/staff/categories', async (request, reply) =>
        reply.code(201).send(staff.createCategory(actor(request), body<CategoryInput>(request))),
      )
      api.put<Id>('/staff/categories/:id', async (request) =>
        staff.updateCategory(actor(request), request.params.id, body<CategoryInput>(request)),
      )
      api.delete<Id>('/staff/categories/:id', async (request, reply) => {
        staff.deleteCategory(actor(request), request.params.id)
        return noContent(reply)
      })

      api.post('/staff/subcategories', async (request, reply) =>
        reply.code(201).send(staff.createSubcategory(actor(request), body<SubcategoryInput>(request))),
      )
      api.put<Id>('/staff/subcategories/:id', async (request) =>
        staff.updateSubcategory(actor(request), request.params.id, body<SubcategoryInput>(request)),
      )
      api.delete<Id>('/staff/subcategories/:id', async (request, reply) => {
        staff.deleteSubcategory(actor(request), request.params.id)
        return noContent(reply)
      })
    },
    { prefix: '/api' },
  )

  const serveWeb = webDist !== undefined && existsSync(webDist)
  if (serveWeb) await app.register(fastifyStatic, { root: webDist })

  app.setNotFoundHandler((request, reply) => {
    const path = request.url.split('?')[0]!
    if (serveWeb && request.method === 'GET' && path !== '/api' && !path.startsWith('/api/')) {
      return reply.sendFile('index.html')
    }
    return reply.code(404).send({ code: 'not_found', message: msg('nothingHere') } satisfies ErrorBody)
  })

  return app
}
