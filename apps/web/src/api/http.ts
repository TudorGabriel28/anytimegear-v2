import { GearError, type ErrorBody, type GearApi, type Period, type ProductQuery } from '@anytimegear/core'

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new GearError('internal', 'We could not reach the shop. Check your connection and try again.')
  }
  if (response.status === 204) return undefined as T

  const data: unknown = await response.json().catch(() => undefined)
  if (response.ok && data !== undefined) return data as T

  const error = data as Partial<ErrorBody> | undefined
  if (error?.code && error.message) throw new GearError(error.code, error.message, error.fields)
  throw new GearError('internal', 'The shop did not answer properly. Try again in a moment.')
}

const withQuery = (path: string, params: URLSearchParams) => (params.size ? `${path}?${params}` : path)

function productParams({ brands, ...query }: ProductQuery): URLSearchParams {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) if (value !== undefined && value !== '') params.set(key, String(value))
  for (const brand of brands ?? []) params.append('brand', brand)
  return params
}

const periodParams = (period?: Period) => new URLSearchParams(period ? { start: period.start, end: period.end } : {})
const id = encodeURIComponent

export function createHttpApi(): GearApi {
  return {
    me: () => request('GET', '/me'),
    register: (input) => request('POST', '/auth/register', input),
    login: (input) => request('POST', '/auth/login', input),
    logout: () => request('POST', '/auth/logout'),
    categories: () => request('GET', '/categories'),
    products: (query = {}) => request('GET', withQuery('/products', productParams(query))),
    product: (slug, period) => request('GET', withQuery(`/products/${id(slug)}`, periodParams(period))),
    availability: (productId, from, days) =>
      request('GET', withQuery(`/products/${id(productId)}/availability`, new URLSearchParams({ from, days: String(days) }))),
    createOrder: (input) => request('POST', '/orders', input),
    orders: () => request('GET', '/orders'),
    cancelOrder: (orderId) => request('POST', `/orders/${id(orderId)}/cancel`),
    staff: {
      orders: () => request('GET', '/staff/orders'),
      returnOrder: (orderId) => request('POST', `/staff/orders/${id(orderId)}/return`),
      createProduct: (input) => request('POST', '/staff/products', input),
      updateProduct: (productId, input) => request('PUT', `/staff/products/${id(productId)}`, input),
      deleteProduct: (productId) => request('DELETE', `/staff/products/${id(productId)}`),
      createCategory: (input) => request('POST', '/staff/categories', input),
      updateCategory: (categoryId, input) => request('PUT', `/staff/categories/${id(categoryId)}`, input),
      deleteCategory: (categoryId) => request('DELETE', `/staff/categories/${id(categoryId)}`),
      createSubcategory: (input) => request('POST', '/staff/subcategories', input),
      updateSubcategory: (subcategoryId, input) => request('PUT', `/staff/subcategories/${id(subcategoryId)}`, input),
      deleteSubcategory: (subcategoryId) => request('DELETE', `/staff/subcategories/${id(subcategoryId)}`),
    },
  }
}
