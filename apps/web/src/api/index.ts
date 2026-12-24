import type { GearApi } from '@anytimegear/core'
import { importWithRetry } from '../lazy.ts'

/** The env check is inlined by Vite, so the HTTP build never includes the in-browser implementation. */
const impl: Promise<GearApi> = import.meta.env.VITE_API_MODE === 'local'
  ? importWithRetry(() => import('./local.ts')).then((m) => m.createLocalApi())
  : importWithRetry(() => import('./http.ts')).then((m) => m.createHttpApi())

export const api: GearApi = {
  me: async () => (await impl).me(),
  register: async (input) => (await impl).register(input),
  login: async (input) => (await impl).login(input),
  logout: async () => (await impl).logout(),
  categories: async () => (await impl).categories(),
  products: async (query) => (await impl).products(query),
  product: async (slug, period) => (await impl).product(slug, period),
  availability: async (id, from, days) => (await impl).availability(id, from, days),
  createOrder: async (input) => (await impl).createOrder(input),
  orders: async () => (await impl).orders(),
  cancelOrder: async (id) => (await impl).cancelOrder(id),
  staff: {
    orders: async () => (await impl).staff.orders(),
    returnOrder: async (id) => (await impl).staff.returnOrder(id),
    createProduct: async (input) => (await impl).staff.createProduct(input),
    updateProduct: async (id, input) => (await impl).staff.updateProduct(id, input),
    deleteProduct: async (id) => (await impl).staff.deleteProduct(id),
    createCategory: async (input) => (await impl).staff.createCategory(input),
    updateCategory: async (id, input) => (await impl).staff.updateCategory(id, input),
    deleteCategory: async (id) => (await impl).staff.deleteCategory(id),
    createSubcategory: async (input) => (await impl).staff.createSubcategory(input),
    updateSubcategory: async (id, input) => (await impl).staff.updateSubcategory(id, input),
    deleteSubcategory: async (id) => (await impl).staff.deleteSubcategory(id),
  },
}

export const isLocalMode = import.meta.env.VITE_API_MODE === 'local'
