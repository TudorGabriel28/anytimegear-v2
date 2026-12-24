/** Shared contract. Dates are inclusive `YYYY-MM-DD` strings; money is integer US cents. */
import type { Localized, MessageRef } from './i18n.ts'

export const MODEL_SHAPES = [
  'basketball', 'soccer-ball', 'football', 'tennis-racket',
  'skis', 'snowboard', 'helmet',
  'kayak', 'paddleboard', 'surfboard',
  'tent', 'backpack',
  'bike', 'skateboard',
] as const
export type ModelShape = (typeof MODEL_SHAPES)[number]

export const LINE_COLORS = ['yellow', 'sky', 'blue', 'lime', 'red'] as const
export type LineColor = (typeof LINE_COLORS)[number]

export type Role = 'customer' | 'staff'

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string
  role: Role
  createdAt: string
}
/** Never leaves the store/service. */
export interface UserRecord extends User { passwordHash: string }

export interface Category {
  id: string
  slug: string
  name: Localized
  line: LineColor
}
export interface Subcategory {
  id: string
  slug: string
  name: Localized
  categoryId: string
}
export interface CategoryTree extends Category { subcategories: Subcategory[] }

export interface Product {
  id: string
  /** Made from the English name; does not change with language. */
  slug: string
  name: Localized
  brand: string
  description: Localized
  specs: { label: Localized; value: Localized }[]
  dailyRate: number
  replacementValue: number
  capacity: number
  subcategoryId: string
  shape: ModelShape
  /** Two hex colours used by the 3D model: [main, accent]. */
  colors: [string, string]
  createdAt: string
}

export interface ProductView extends Product {
  category: Category
  subcategory: Subcategory
  /** Units free for the requested period; free today when no period was given. */
  available: number
}

export interface Period { start: string; end: string }

export type ProductSort = 'popular' | 'newest' | 'price-asc' | 'price-desc'

export interface ProductQuery {
  q?: string
  /** Category or subcategory slugs. */
  category?: string
  subcategory?: string
  brands?: string[]
  minRate?: number
  maxRate?: number
  start?: string
  end?: string
  quantity?: number
  sort?: ProductSort
}

export interface ProductList {
  items: ProductView[]
  total: number
  /** Facets ignore the brand and price filters, so choices do not vanish as you pick them. */
  facets: { brands: { name: string; count: number }[]; minRate: number; maxRate: number }
}

export interface DayAvailability { date: string; available: number }

export type OrderStatus = 'booked' | 'returned' | 'cancelled'
/** Derived from status and today's date. */
export type OrderPhase = 'upcoming' | 'active' | 'overdue' | 'returned' | 'cancelled'

export interface OrderLine {
  productId: string
  /** Snapshot, so history survives edits and deletions. */
  productName: Localized
  shape: ModelShape
  colors: [string, string]
  dailyRate: number
  quantity: number
}
export interface Order extends Period {
  id: string
  /** Short human reference such as "AG-7K2M9". */
  reference: string
  userId: string
  lines: OrderLine[]
  days: number
  total: number
  status: OrderStatus
  createdAt: string
}
export interface OrderView extends Order { phase: OrderPhase }
export interface StaffOrderView extends OrderView {
  customer: Pick<User, 'id' | 'email' | 'firstName' | 'lastName' | 'phone'>
}

export interface RegisterInput {
  email: string
  password: string
  firstName: string
  lastName: string
  phone: string
}
export interface LoginInput { email: string; password: string }
export interface CreateOrderInput extends Period {
  items: { productId: string; quantity: number }[]
}
export type ProductInput = Omit<Product, 'id' | 'slug' | 'createdAt'>
export interface CategoryInput { name: Localized; line: LineColor }
export interface SubcategoryInput { name: Localized; categoryId: string }

export type ErrorCode =
  | 'validation' | 'unauthenticated' | 'forbidden' | 'not_found' | 'conflict' | 'out_of_stock' | 'internal'

export interface ErrorBody {
  code: ErrorCode
  /** Safe to show to the user, after `translate(message, lang)`. */
  message: MessageRef
  /** Per-field messages for `validation`, keyed by input path ("email", "name.ro", "items.0.quantity"). */
  fields?: Record<string, MessageRef>
}

/** The only thing the web app talks to. HTTP and in-browser versions both implement it; failures reject with GearError. */
export interface GearApi {
  me(): Promise<User | null>
  register(input: RegisterInput): Promise<User>
  login(input: LoginInput): Promise<User>
  logout(): Promise<void>

  categories(): Promise<CategoryTree[]>
  products(query?: ProductQuery): Promise<ProductList>
  product(slug: string, period?: Period): Promise<ProductView>
  /** Per-day free units from `from`, for `days` days (max 120). */
  availability(productId: string, from: string, days: number): Promise<DayAvailability[]>

  createOrder(input: CreateOrderInput): Promise<OrderView>
  orders(): Promise<OrderView[]>
  cancelOrder(id: string): Promise<OrderView>

  staff: {
    orders(): Promise<StaffOrderView[]>
    returnOrder(id: string): Promise<StaffOrderView>
    createProduct(input: ProductInput): Promise<ProductView>
    updateProduct(id: string, input: ProductInput): Promise<ProductView>
    deleteProduct(id: string): Promise<void>
    createCategory(input: CategoryInput): Promise<Category>
    updateCategory(id: string, input: CategoryInput): Promise<Category>
    deleteCategory(id: string): Promise<void>
    createSubcategory(input: SubcategoryInput): Promise<Subcategory>
    updateSubcategory(id: string, input: SubcategoryInput): Promise<Subcategory>
    deleteSubcategory(id: string): Promise<void>
  }
}
