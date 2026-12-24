import { addDays, daysInclusive } from './dates.ts'
import type { Store } from './store.ts'
import type { Category, LineColor, ModelShape, Order, OrderStatus, Product, Subcategory } from './types.ts'

export interface Catalogue {
  categories: Category[]
  subcategories: Subcategory[]
  products: Product[]
}

const CATEGORIES: [name: string, line: LineColor, subcategories: string[]][] = [
  ['Court', 'yellow', ['Balls', 'Rackets']],
  ['Snow', 'sky', ['Skis', 'Snowboards', 'Helmets']],
  ['Water', 'blue', ['Kayaks', 'Paddleboards', 'Surfboards']],
  ['Trail', 'lime', ['Tents', 'Backpacks']],
  ['Wheels', 'red', ['Bikes', 'Skateboards']],
]

type Row = [
  subcategory: string,
  shape: ModelShape,
  brand: string,
  name: string,
  dailyRate: number,
  replacementValue: number,
  capacity: number,
  main: string,
  accent: string,
  created: string,
  specs: string,
  description: string,
]

// Specs are "Label: value" pairs separated by "; ".
const PRODUCTS: Row[] = [
  ['balls', 'basketball', 'Pellworth', 'Pellworth Arc 7 basketball', 300, 4500, 20, '#E8641B', '#3B2A6E', '2025-03-04',
    'Size: 7; Cover: Composite leather; Use: Indoor and outdoor',
    'A full-size ball with a deep channel for grip. It holds up on tarmac as well as on wood.'],
  ['balls', 'basketball', 'Quillet', 'Quillet Street 6 basketball', 200, 2800, 16, '#D9435E', '#FFD166', '2025-07-19',
    'Size: 6; Cover: Rubber; Use: Outdoor',
    'A tough rubber ball for outdoor courts and youth games.'],
  ['balls', 'soccer-ball', 'Okapo', 'Okapo Matchday 5 football', 300, 4000, 20, '#F4F4EF', '#E23D28', '2025-05-11',
    'Size: 5; Panels: 32; Surface: Grass and turf',
    'A stitched match ball that keeps its shape through wet games.'],
  ['balls', 'football', 'Pellworth', 'Pellworth Gridline American football', 250, 3500, 12, '#9A4A24', '#F2E9D8', '2024-11-02',
    'Size: Official; Cover: Composite leather; Laces: Raised',
    'A regulation-size ball with tacky laces for an easy spiral.'],
  ['rackets', 'tennis-racket', 'Varnholt', 'Varnholt Rally 100 racket', 900, 18000, 10, '#C8E03A', '#2D3A8C', '2025-02-20',
    'Head size: 100 sq in; Weight: 300 g; Grip: 4 3/8 in',
    'An all-round frame for players who have had a few lessons. Strung and ready to play.'],
  ['rackets', 'tennis-racket', 'Quillet', 'Quillet Junior 25 racket', 500, 6000, 8, '#FF7A45', '#5B2A86', '2025-06-03',
    'Length: 25 in; Weight: 240 g; Ages: 9 to 11',
    'A shorter, lighter racket sized for children.'],
  ['rackets', 'tennis-racket', 'Varnholt', 'Varnholt Touch 97 racket', 1200, 24000, 4, '#B3263B', '#F5F1E8', '2026-01-15',
    'Head size: 97 sq in; Weight: 315 g; Grip: 4 1/4 in',
    'A heavier, control-minded frame for confident hitters.'],

  ['skis', 'skis', 'Mirelune', 'Mirelune Piste 78 skis', 3200, 52000, 12, '#E8372E', '#F6F2EA', '2024-10-12',
    'Waist: 78 mm; Lengths: 156 to 177 cm; Bindings: Fitted at pickup',
    'Forgiving piste skis that turn easily at slow speeds. Poles are included.'],
  ['skis', 'skis', 'Mirelune', 'Mirelune Ridge 96 all-mountain skis', 4500, 78000, 8, '#3457D5', '#FF9F1C', '2025-11-08',
    'Waist: 96 mm; Lengths: 164 to 184 cm; Bindings: Fitted at pickup',
    'A wider ski for mixed snow on and beside the piste.'],
  ['skis', 'skis', 'Zephrin', 'Zephrin Mini junior skis', 1800, 22000, 10, '#8E44AD', '#FFE156', '2025-10-30',
    'Lengths: 100 to 140 cm; Ages: 5 to 11; Poles: Included',
    'Short, soft skis for children learning to turn and stop.'],
  ['snowboards', 'snowboard', 'Zephrin', 'Zephrin Drift 154 snowboard', 3500, 45000, 8, '#FF5A8A', '#3A2E91', '2024-12-01',
    'Length: 154 cm; Profile: Hybrid camber; Flex: Medium',
    'A twin board for riding the whole mountain, with bindings fitted at pickup.'],
  ['snowboards', 'snowboard', 'Mirelune', 'Mirelune Float 162 powder board', 4200, 62000, 4, '#F2B705', '#B0303C', '2026-01-09',
    'Length: 162 cm; Profile: Directional rocker; Flex: Medium stiff',
    'A wide nose and set-back stance keep you on top of fresh snow.'],
  ['snowboards', 'snowboard', 'Zephrin', 'Zephrin First 140 snowboard', 2600, 30000, 6, '#4CB944', '#F9F4E8', '2025-09-22',
    'Length: 140 cm; Profile: Flat; Flex: Soft',
    'A soft, short board that is hard to catch an edge on.'],
  ['helmets', 'helmet', 'Tarnby', 'Tarnby Summit snow helmet', 800, 11000, 20, '#F5F5F0', '#2C62F0', '2025-01-14',
    'Sizes: S to L; Vents: Adjustable; Fits goggles: Yes',
    'A warm helmet with adjustable vents and a dial fit.'],
  ['helmets', 'helmet', 'Tarnby', 'Tarnby Junior snow helmet', 600, 7000, 15, '#FF8C1A', '#7A2E8E', '2025-08-27',
    'Sizes: XS and S; Ear pads: Removable; Ages: 4 to 10',
    'A light helmet for children with soft ear pads.'],

  ['kayaks', 'kayak', 'Okapo', 'Okapo Cove sit-on-top kayak', 4000, 65000, 6, '#FFB000', '#C0392B', '2025-04-02',
    'Length: 3.0 m; Seats: 1; Max load: 135 kg',
    'A stable single kayak for calm lakes and sheltered bays. Paddle and buoyancy aid included.'],
  ['kayaks', 'kayak', 'Okapo', 'Okapo Pair tandem kayak', 6000, 98000, 4, '#E5432D', '#F7E27A', '2025-05-29',
    'Length: 3.7 m; Seats: 2; Max load: 220 kg',
    'A two-seat sit-on-top with room for a dry bag. Two paddles and buoyancy aids included.'],
  ['kayaks', 'kayak', 'Varnholt', 'Varnholt Fjord touring kayak', 5500, 120000, 3, '#2C62F0', '#F4F4EF', '2024-09-17',
    'Length: 4.6 m; Seats: 1; Hatches: 2',
    'A longer, faster kayak with sealed hatches for day trips.'],
  ['paddleboards', 'paddleboard', 'Drumlin', 'Drumlin Calm 10\'6 paddleboard', 3000, 48000, 10, '#7CC8FF', '#FF6B4A', '2025-04-21',
    'Length: 10 ft 6 in; Type: Inflatable; Max load: 120 kg',
    'An inflatable all-round board with pump, paddle and leash in one bag.'],
  ['paddleboards', 'paddleboard', 'Drumlin', 'Drumlin Glide 12\'6 touring board', 4000, 70000, 4, '#F25F9C', '#FFF3D6', '2026-03-11',
    'Length: 12 ft 6 in; Type: Inflatable; Max load: 140 kg',
    'A pointed nose and longer hull make distance paddling easier.'],
  ['surfboards', 'surfboard', 'Drumlin', 'Drumlin Soft 8\'0 foam surfboard', 2500, 32000, 8, '#FFD23F', '#2C62F0', '2025-06-15',
    'Length: 8 ft 0 in; Volume: 80 L; Fins: 3 soft',
    'A big soft-top that catches small waves early. Good for first lessons.'],
  ['surfboards', 'surfboard', 'Quillet', 'Quillet Fish 5\'10 surfboard', 3000, 52000, 4, '#FF6F59', '#43308F', '2026-04-05',
    'Length: 5 ft 10 in; Volume: 34 L; Fins: Twin',
    'A short, wide board that stays quick in weak surf.'],
  ['surfboards', 'surfboard', 'Drumlin', 'Drumlin Log 9\'2 longboard', 3500, 68000, 3, '#EDE6D6', '#D64933', '2025-03-30',
    'Length: 9 ft 2 in; Volume: 72 L; Fins: Single',
    'A classic longboard for smooth, slow-rolling waves.'],

  ['tents', 'tent', 'Tarnby', 'Tarnby Bivvy 2 tent', 1800, 26000, 10, '#B4DB3C', '#E4572E', '2025-03-18',
    'Sleeps: 2; Weight: 2.1 kg; Seasons: 3',
    'A light dome tent that two people can pitch in a few minutes.'],
  ['tents', 'tent', 'Tarnby', 'Tarnby Family 4 tent', 3000, 45000, 6, '#F28C28', '#2F4B9B', '2025-07-02',
    'Sleeps: 4; Weight: 7.8 kg; Standing height: 190 cm',
    'A roomy tent with a porch and enough height to stand up in.'],
  ['tents', 'tent', 'Pellworth', 'Pellworth Alpine 2 four-season tent', 3400, 62000, 4, '#D7263D', '#FFD166', '2024-10-28',
    'Sleeps: 2; Weight: 3.2 kg; Seasons: 4',
    'A strong, low tent built for wind and snow.'],
  ['backpacks', 'backpack', 'Varnholt', 'Varnholt Haul 65 backpack', 1200, 21000, 12, '#C2452D', '#F2C14E', '2025-02-08',
    'Volume: 65 L; Back length: Adjustable; Rain cover: Included',
    'A trekking pack for trips of several nights.'],
  ['backpacks', 'backpack', 'Varnholt', 'Varnholt Day 28 backpack', 700, 11000, 15, '#5E60CE', '#B4DB3C', '2026-05-12',
    'Volume: 28 L; Weight: 900 g; Hydration sleeve: Yes',
    'A compact day pack with a ventilated back panel.'],
  ['backpacks', 'backpack', 'Pellworth', 'Pellworth Kid Carrier pack', 1500, 24000, 5, '#2E86DE', '#FF7F50', '2025-08-09',
    'Child weight: Up to 18 kg; Sunshade: Included; Storage: 20 L',
    'A framed carrier for taking a small child on a walk.'],

  ['bikes', 'bike', 'Zephrin', 'Zephrin Town city bike', 2500, 55000, 14, '#2C62F0', '#FFC72E', '2025-04-12',
    'Gears: 7; Frame sizes: S to L; Lock: Included',
    'An upright bike with mudguards, a rack and lights.'],
  ['bikes', 'bike', 'Okapo', 'Okapo Scree hardtail mountain bike', 4500, 110000, 8, '#F0472E', '#F4F4EF', '2025-09-01',
    'Gears: 12; Fork travel: 120 mm; Wheels: 29 in',
    'A front-suspension mountain bike for forest tracks and blue trails.'],
  ['bikes', 'bike', 'Zephrin', 'Zephrin Current e-bike', 6500, 260000, 5, '#F7F3E9', '#8E44AD', '2026-06-20',
    'Range: Up to 80 km; Motor: 250 W; Charger: Included',
    'An electric city bike that takes the work out of hills and headwinds.'],
  ['bikes', 'bike', 'Quillet', 'Quillet Sprout kids bike 20', 1200, 18000, 8, '#FF4F9A', '#FFE156', '2025-05-06',
    'Wheels: 20 in; Ages: 6 to 9; Gears: 6',
    'A light children\'s bike with easy-reach brakes.'],
  ['skateboards', 'skateboard', 'Drumlin', 'Drumlin Curb 8.0 skateboard', 800, 8000, 12, '#FFC72E', '#D7263D', '2025-01-25',
    'Deck width: 8.0 in; Wheels: 52 mm; Hardness: 99A',
    'A standard popsicle deck for the skate park.'],
  ['skateboards', 'skateboard', 'Drumlin', 'Drumlin Coast longboard', 1100, 13000, 7, '#48BFE3', '#F25C54', '2025-10-03',
    'Length: 102 cm; Wheels: 70 mm; Hardness: 78A',
    'A long board with soft wheels for relaxed cruising.'],
  ['skateboards', 'skateboard', 'Quillet', 'Quillet Pocket cruiser', 700, 7000, 2, '#9B5DE5', '#F9C80E', '2026-07-14',
    'Length: 57 cm; Wheels: 59 mm; Hardness: 78A',
    'A small plastic cruiser that fits in a backpack.'],
]

const slug = (name: string): string =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function seedCatalogue(): Catalogue {
  const categories: Category[] = []
  const subcategories: Subcategory[] = []
  for (const [name, line, names] of CATEGORIES) {
    const categoryId = `cat-${slug(name)}`
    categories.push({ id: categoryId, slug: slug(name), name, line })
    for (const sub of names) subcategories.push({ id: `sub-${slug(sub)}`, slug: slug(sub), name: sub, categoryId })
  }
  const products = PRODUCTS.map(
    ([sub, shape, brand, name, dailyRate, replacementValue, capacity, main, accent, created, specs, description]): Product => ({
      id: `prd-${slug(name)}`,
      slug: slug(name),
      name,
      brand,
      description,
      specs: specs.split('; ').map((pair) => {
        const [label = '', value = ''] = pair.split(': ')
        return { label, value }
      }),
      dailyRate,
      replacementValue,
      capacity,
      subcategoryId: `sub-${sub}`,
      shape,
      colors: [main, accent],
      createdAt: `${created}T09:00:00.000Z`,
    }),
  )
  return { categories, subcategories, products }
}

/** Fills an empty store with the catalogue. Returns false if it already has products. */
export function seedStore(store: Store): boolean {
  return store.transaction(() => {
    if (store.products.list().length > 0) return false
    const { categories, subcategories, products } = seedCatalogue()
    // A store whose products were all deleted may still hold categories.
    for (const c of categories) if (!store.categories.get(c.id)) store.categories.insert(c)
    for (const s of subcategories) if (!store.subcategories.get(s.id)) store.subcategories.insert(s)
    for (const p of products) store.products.insert(p)
    return true
  })
}

type DemoOrder = [
  from: number,
  to: number,
  status: OrderStatus,
  /** [product position, quantity] */
  items: [number, number][],
]

// Offsets are days from today.
const DEMO_ORDERS: DemoOrder[] = [
  [-40, -37, 'returned', [[0, 4], [2, 2]]],
  [-20, -18, 'returned', [[29, 2]]],
  [-6, -2, 'booked', [[23, 1], [26, 1]]],
  [-1, 2, 'booked', [[15, 2], [18, 1]]],
  [3, 6, 'booked', [[29, 6], [30, 3], [0, 8]]],
  [8, 12, 'booked', [[7, 6], [10, 4], [13, 8]]],
  [10, 11, 'cancelled', [[20, 1]]],
  [15, 22, 'booked', [[18, 7], [23, 5], [15, 4], [4, 6]]],
  [26, 29, 'booked', [[31, 4], [8, 5], [35, 2]]],
]

export function seedDemoOrders(today: string, userId: string, products: Product[]): Order[] {
  if (products.length === 0) return []
  return DEMO_ORDERS.map(([from, to, status, items], index) => {
    const start = addDays(today, from)
    const end = addDays(today, to)
    const lines = items.map(([position, quantity]) => {
      const p = products[position % products.length]!
      return {
        productId: p.id,
        productName: p.name,
        shape: p.shape,
        colors: p.colors,
        dailyRate: p.dailyRate,
        quantity: Math.min(quantity, Math.max(1, p.capacity)),
      }
    })
    const days = daysInclusive(start, end)
    return {
      id: `ord-demo-${index + 1}`,
      reference: `AG-DEMO${index + 1}`,
      userId,
      start,
      end,
      lines,
      days,
      total: lines.reduce((sum, l) => sum + l.dailyRate * l.quantity, 0) * days,
      status,
      createdAt: `${addDays(today, Math.min(from - 3, -1))}T10:0${index}:00.000Z`,
    }
  })
}
