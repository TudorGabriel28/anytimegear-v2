import {
  type CategoryInput, type CreateOrderInput, GearError, type LoginInput, type Period, type ProductInput,
  type ProductQuery, type RegisterInput, type SubcategoryInput,
} from '@anytimegear/core'
import { keepPreviousData, QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './index.ts'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Only unexpected failures are worth a second go; "not found" and friends will not change.
      retry: (count, error) => count < 1 && !(error instanceof GearError && error.code !== 'internal'),
    },
    mutations: { retry: false },
  },
})

export const keys = {
  me: ['me'] as const,
  categories: ['categories'] as const,
  products: (query: ProductQuery) => ['products', query] as const,
  product: (slug: string, period?: Period) => ['product', slug, period ?? null] as const,
  availability: (id: string, from: string, days: number) => ['availability', id, from, days] as const,
  orders: ['orders'] as const,
  staffOrders: ['staff', 'orders'] as const,
}

export const useCategories = () => useQuery({ queryKey: keys.categories, queryFn: () => api.categories() })

export const useProducts = (query: ProductQuery = {}) =>
  useQuery({ queryKey: keys.products(query), queryFn: () => api.products(query), placeholderData: keepPreviousData })

export const productQueryOptions = (slug: string, period?: Period) => ({
  queryKey: keys.product(slug, period),
  queryFn: () => api.product(slug, period),
})

export const useProduct = (slug: string, period?: Period) =>
  useQuery({
    ...productQueryOptions(slug, period),
    // Keep the page while dates change, but never show another product's data.
    placeholderData: (previous) => (previous?.slug === slug ? previous : undefined),
  })

export const useAvailability = (productId: string | undefined, from: string, days: number) =>
  useQuery({
    queryKey: keys.availability(productId ?? '', from, days),
    queryFn: () => api.availability(productId!, from, days),
    enabled: productId != null,
    placeholderData: (previous, query) => (query?.queryKey[1] === productId ? previous : undefined),
  })

export const useOrders = (enabled = true) => useQuery({ queryKey: keys.orders, queryFn: () => api.orders(), enabled })
export const useStaffOrders = () => useQuery({ queryKey: keys.staffOrders, queryFn: () => api.staff.orders() })

/** Runs a mutation and marks the given query families stale afterwards (also after failures, to resync). */
function useApiMutation<TInput, TOutput>(run: (input: TInput) => Promise<TOutput>, families: string[]) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSettled: () => Promise.all(families.map((key) => client.invalidateQueries({ queryKey: [key] }))),
  })
}

const STOCK = ['products', 'product', 'availability', 'orders', 'staff']
const CATALOGUE = ['categories', 'products', 'product']

export const useCreateOrder = () => useApiMutation((input: CreateOrderInput) => api.createOrder(input), STOCK)
export const useCancelOrder = () => useApiMutation((id: string) => api.cancelOrder(id), STOCK)
export const useReturnOrder = () => useApiMutation((id: string) => api.staff.returnOrder(id), STOCK)

export const useCreateProduct = () => useApiMutation((input: ProductInput) => api.staff.createProduct(input), CATALOGUE)
export const useUpdateProduct = () =>
  useApiMutation(({ id, input }: { id: string; input: ProductInput }) => api.staff.updateProduct(id, input), [...CATALOGUE, 'availability'])
export const useDeleteProduct = () => useApiMutation((id: string) => api.staff.deleteProduct(id), CATALOGUE)
export const useCreateCategory = () => useApiMutation((input: CategoryInput) => api.staff.createCategory(input), CATALOGUE)
export const useUpdateCategory = () =>
  useApiMutation(({ id, input }: { id: string; input: CategoryInput }) => api.staff.updateCategory(id, input), CATALOGUE)
export const useDeleteCategory = () => useApiMutation((id: string) => api.staff.deleteCategory(id), CATALOGUE)
export const useCreateSubcategory = () => useApiMutation((input: SubcategoryInput) => api.staff.createSubcategory(input), CATALOGUE)
export const useUpdateSubcategory = () =>
  useApiMutation(({ id, input }: { id: string; input: SubcategoryInput }) => api.staff.updateSubcategory(id, input), CATALOGUE)
export const useDeleteSubcategory = () => useApiMutation((id: string) => api.staff.deleteSubcategory(id), CATALOGUE)

/** Sign-in state changes drop everything that belongs to the previous person. */
function useSessionMutation<TInput, TOutput>(run: (input: TInput) => Promise<TOutput>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSuccess: async () => {
      await client.cancelQueries({ queryKey: keys.me })
      client.removeQueries({ queryKey: keys.orders })
      client.removeQueries({ queryKey: ['staff'] })
      await client.refetchQueries({ queryKey: keys.me })
    },
  })
}

export const useLogin = () => useSessionMutation((input: LoginInput) => api.login(input))
export const useRegister = () => useSessionMutation((input: RegisterInput) => api.register(input))
export const useLogout = () => useSessionMutation(() => api.logout())
