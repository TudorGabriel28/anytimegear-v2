import { addDays, daysInclusive } from './dates.ts'
import type { Localized } from './i18n.ts'
import type { Store } from './store.ts'
import type { Category, LineColor, ModelShape, Order, OrderStatus, Product, Subcategory } from './types.ts'

export interface Catalogue {
  categories: Category[]
  subcategories: Subcategory[]
  products: Product[]
}

type Text = [en: string, ro: string]

const CATEGORIES: [name: Text, line: LineColor, subcategories: Text[]][] = [
  [['Court', 'Teren'], 'yellow', [['Balls', 'Mingi'], ['Rackets', 'Rachete']]],
  [['Snow', 'Zăpadă'], 'sky', [['Skis', 'Schiuri'], ['Snowboards', 'Snowboarduri'], ['Helmets', 'Căști']]],
  [['Water', 'Apă'], 'blue', [['Kayaks', 'Caiace'], ['Paddleboards', 'Plăci SUP'], ['Surfboards', 'Plăci de surf']]],
  [['Trail', 'Drumeție'], 'lime', [['Tents', 'Corturi'], ['Backpacks', 'Rucsacuri']]],
  [['Wheels', 'Pe roți'], 'red', [['Bikes', 'Biciclete'], ['Skateboards', 'Skateboarduri']]],
]

type Row = [
  subcategory: string,
  shape: ModelShape,
  brand: string,
  name: Text,
  dailyRate: number,
  replacementValue: number,
  capacity: number,
  main: string,
  accent: string,
  created: string,
  specs: Text,
  description: Text,
]

// Every text is [English, Romanian]. Specs are "Label: value" pairs separated by "; ", in the same order in both.
const PRODUCTS: Row[] = [
  ['balls', 'basketball', 'Pellworth', ['Pellworth Arc 7 basketball', 'Minge de baschet Pellworth Arc 7'], 300, 4500, 20, '#E8641B', '#3B2A6E', '2025-03-04',
    [
      'Size: 7; Cover: Composite leather; Use: Indoor and outdoor',
      'Mărime: 7; Material: Piele sintetică; Utilizare: Interior și exterior',
    ],
    [
      'A full-size ball with a deep channel for grip. It holds up on tarmac as well as on wood.',
      'O minge de mărime oficială, cu șanțuri adânci pentru o priză bună. Rezistă atât pe asfalt, cât și pe parchet.',
    ]],
  ['balls', 'basketball', 'Quillet', ['Quillet Street 6 basketball', 'Minge de baschet Quillet Street 6'], 200, 2800, 16, '#D9435E', '#FFD166', '2025-07-19',
    [
      'Size: 6; Cover: Rubber; Use: Outdoor',
      'Mărime: 6; Material: Cauciuc; Utilizare: Exterior',
    ],
    [
      'A tough rubber ball for outdoor courts and youth games.',
      'O minge rezistentă din cauciuc, pentru terenuri în aer liber și meciuri de juniori.',
    ]],
  ['balls', 'soccer-ball', 'Okapo', ['Okapo Matchday 5 football', 'Minge de fotbal Okapo Matchday 5'], 300, 4000, 20, '#F4F4EF', '#E23D28', '2025-05-11',
    [
      'Size: 5; Panels: 32; Surface: Grass and turf',
      'Mărime: 5; Panouri: 32; Suprafață: Gazon natural și sintetic',
    ],
    [
      'A stitched match ball that keeps its shape through wet games.',
      'O minge de meci cusută, care își păstrează forma și pe ploaie.',
    ]],
  ['balls', 'football', 'Pellworth', ['Pellworth Gridline American football', 'Minge de fotbal american Pellworth Gridline'], 250, 3500, 12, '#9A4A24', '#F2E9D8', '2024-11-02',
    [
      'Size: Official; Cover: Composite leather; Laces: Raised',
      'Mărime: Oficială; Material: Piele sintetică; Șireturi: În relief',
    ],
    [
      'A regulation-size ball with tacky laces for an easy spiral.',
      'O minge de dimensiuni regulamentare, cu șireturi aderente, ca să o arunci ușor în spirală.',
    ]],
  ['rackets', 'tennis-racket', 'Varnholt', ['Varnholt Rally 100 racket', 'Rachetă de tenis Varnholt Rally 100'], 900, 18000, 10, '#C8E03A', '#2D3A8C', '2025-02-20',
    [
      'Head size: 100 sq in; Weight: 300 g; Grip: 4 3/8 in',
      'Suprafața de lovire: 645 cm²; Greutate: 300 g; Mâner: 4 3/8 inch',
    ],
    [
      'An all-round frame for players who have had a few lessons. Strung and ready to play.',
      'O rachetă bună la toate, pentru cine a luat deja câteva lecții. Vine racordată, gata de joc.',
    ]],
  ['rackets', 'tennis-racket', 'Quillet', ['Quillet Junior 25 racket', 'Rachetă de tenis Quillet Junior 25'], 500, 6000, 8, '#FF7A45', '#5B2A86', '2025-06-03',
    [
      'Length: 25 in; Weight: 240 g; Ages: 9 to 11',
      'Lungime: 63,5 cm; Greutate: 240 g; Vârstă: 9–11 ani',
    ],
    [
      'A shorter, lighter racket sized for children.',
      'O rachetă mai scurtă și mai ușoară, pe măsura copiilor.',
    ]],
  ['rackets', 'tennis-racket', 'Varnholt', ['Varnholt Touch 97 racket', 'Rachetă de tenis Varnholt Touch 97'], 1200, 24000, 4, '#B3263B', '#F5F1E8', '2026-01-15',
    [
      'Head size: 97 sq in; Weight: 315 g; Grip: 4 1/4 in',
      'Suprafața de lovire: 626 cm²; Greutate: 315 g; Mâner: 4 1/4 inch',
    ],
    [
      'A heavier, control-minded frame for confident hitters.',
      'O rachetă mai grea, gândită pentru control, pentru jucători siguri pe lovituri.',
    ]],

  ['skis', 'skis', 'Mirelune', ['Mirelune Piste 78 skis', 'Schiuri de pârtie Mirelune Piste 78'], 3200, 52000, 12, '#E8372E', '#F6F2EA', '2024-10-12',
    [
      'Waist: 78 mm; Lengths: 156 to 177 cm; Bindings: Fitted at pickup',
      'Lățime la mijloc: 78 mm; Lungimi: 156–177 cm; Legături: Reglate la ridicare',
    ],
    [
      'Forgiving piste skis that turn easily at slow speeds. Poles are included.',
      'Schiuri de pârtie care iartă greșelile și virează ușor la viteze mici. Bețele sunt incluse.',
    ]],
  ['skis', 'skis', 'Mirelune', ['Mirelune Ridge 96 all-mountain skis', 'Schiuri all-mountain Mirelune Ridge 96'], 4500, 78000, 8, '#3457D5', '#FF9F1C', '2025-11-08',
    [
      'Waist: 96 mm; Lengths: 164 to 184 cm; Bindings: Fitted at pickup',
      'Lățime la mijloc: 96 mm; Lungimi: 164–184 cm; Legături: Reglate la ridicare',
    ],
    [
      'A wider ski for mixed snow on and beside the piste.',
      'Un schi mai lat, pentru zăpadă variată, pe pârtie și pe lângă ea.',
    ]],
  ['skis', 'skis', 'Zephrin', ['Zephrin Mini junior skis', 'Schiuri pentru copii Zephrin Mini'], 1800, 22000, 10, '#8E44AD', '#FFE156', '2025-10-30',
    [
      'Lengths: 100 to 140 cm; Ages: 5 to 11; Poles: Included',
      'Lungimi: 100–140 cm; Vârstă: 5–11 ani; Bețe: Incluse',
    ],
    [
      'Short, soft skis for children learning to turn and stop.',
      'Schiuri scurte și moi, pentru copiii care învață să vireze și să se oprească.',
    ]],
  ['snowboards', 'snowboard', 'Zephrin', ['Zephrin Drift 154 snowboard', 'Placă de snowboard Zephrin Drift 154'], 3500, 45000, 8, '#FF5A8A', '#3A2E91', '2024-12-01',
    [
      'Length: 154 cm; Profile: Hybrid camber; Flex: Medium',
      'Lungime: 154 cm; Profil: Camber hibrid; Flexibilitate: Medie',
    ],
    [
      'A twin board for riding the whole mountain, with bindings fitted at pickup.',
      'O placă twin-tip pentru orice teren de pe munte, cu legături reglate la ridicare.',
    ]],
  ['snowboards', 'snowboard', 'Mirelune', ['Mirelune Float 162 powder board', 'Placă de snowboard pentru pudră Mirelune Float 162'], 4200, 62000, 4, '#F2B705', '#B0303C', '2026-01-09',
    [
      'Length: 162 cm; Profile: Directional rocker; Flex: Medium stiff',
      'Lungime: 162 cm; Profil: Rocker direcțional; Flexibilitate: Medie spre rigidă',
    ],
    [
      'A wide nose and set-back stance keep you on top of fresh snow.',
      'Vârful lat și poziția retrasă te țin deasupra zăpezii proaspete.',
    ]],
  ['snowboards', 'snowboard', 'Zephrin', ['Zephrin First 140 snowboard', 'Placă de snowboard Zephrin First 140'], 2600, 30000, 6, '#4CB944', '#F9F4E8', '2025-09-22',
    [
      'Length: 140 cm; Profile: Flat; Flex: Soft',
      'Lungime: 140 cm; Profil: Plat; Flexibilitate: Moale',
    ],
    [
      'A soft, short board that is hard to catch an edge on.',
      'O placă moale și scurtă, cu care e greu să agăți cantul.',
    ]],
  ['helmets', 'helmet', 'Tarnby', ['Tarnby Summit snow helmet', 'Cască de schi Tarnby Summit'], 800, 11000, 20, '#F5F5F0', '#2C62F0', '2025-01-14',
    [
      'Sizes: S to L; Vents: Adjustable; Fits goggles: Yes',
      'Mărimi: S–L; Aerisire: Reglabilă; Compatibilă cu ochelarii de schi: Da',
    ],
    [
      'A warm helmet with adjustable vents and a dial fit.',
      'O cască călduroasă, cu aerisire reglabilă și rotiță de ajustare.',
    ]],
  ['helmets', 'helmet', 'Tarnby', ['Tarnby Junior snow helmet', 'Cască de schi pentru copii Tarnby Junior'], 600, 7000, 15, '#FF8C1A', '#7A2E8E', '2025-08-27',
    [
      'Sizes: XS and S; Ear pads: Removable; Ages: 4 to 10',
      'Mărimi: XS și S; Protecții pentru urechi: Detașabile; Vârstă: 4–10 ani',
    ],
    [
      'A light helmet for children with soft ear pads.',
      'O cască ușoară pentru copii, cu protecții moi pentru urechi.',
    ]],

  ['kayaks', 'kayak', 'Okapo', ['Okapo Cove sit-on-top kayak', 'Caiac sit-on-top Okapo Cove'], 4000, 65000, 6, '#FFB000', '#C0392B', '2025-04-02',
    [
      'Length: 3.0 m; Seats: 1; Max load: 135 kg',
      'Lungime: 3,0 m; Locuri: 1; Sarcină maximă: 135 kg',
    ],
    [
      'A stable single kayak for calm lakes and sheltered bays. Paddle and buoyancy aid included.',
      'Un caiac stabil de o persoană, pentru lacuri liniștite și golfuri ferite. Vâsla și vesta de flotabilitate sunt incluse.',
    ]],
  ['kayaks', 'kayak', 'Okapo', ['Okapo Pair tandem kayak', 'Caiac tandem Okapo Pair'], 6000, 98000, 4, '#E5432D', '#F7E27A', '2025-05-29',
    [
      'Length: 3.7 m; Seats: 2; Max load: 220 kg',
      'Lungime: 3,7 m; Locuri: 2; Sarcină maximă: 220 kg',
    ],
    [
      'A two-seat sit-on-top with room for a dry bag. Two paddles and buoyancy aids included.',
      'Un caiac sit-on-top de două persoane, cu loc pentru un sac impermeabil. Include două vâsle și veste de flotabilitate.',
    ]],
  ['kayaks', 'kayak', 'Varnholt', ['Varnholt Fjord touring kayak', 'Caiac de tură Varnholt Fjord'], 5500, 120000, 3, '#2C62F0', '#F4F4EF', '2024-09-17',
    [
      'Length: 4.6 m; Seats: 1; Hatches: 2',
      'Lungime: 4,6 m; Locuri: 1; Compartimente etanșe: 2',
    ],
    [
      'A longer, faster kayak with sealed hatches for day trips.',
      'Un caiac mai lung și mai rapid, cu compartimente etanșe, pentru ture de o zi.',
    ]],
  ['paddleboards', 'paddleboard', 'Drumlin', ['Drumlin Calm 10\'6 paddleboard', 'Placă SUP Drumlin Calm 10\'6'], 3000, 48000, 10, '#7CC8FF', '#FF6B4A', '2025-04-21',
    [
      'Length: 10 ft 6 in; Type: Inflatable; Max load: 120 kg',
      'Lungime: 3,20 m; Tip: Gonflabilă; Sarcină maximă: 120 kg',
    ],
    [
      'An inflatable all-round board with pump, paddle and leash in one bag.',
      'O placă gonflabilă bună la toate, cu pompă, vâslă și leash în același rucsac.',
    ]],
  ['paddleboards', 'paddleboard', 'Drumlin', ['Drumlin Glide 12\'6 touring board', 'Placă SUP de tură Drumlin Glide 12\'6'], 4000, 70000, 4, '#F25F9C', '#FFF3D6', '2026-03-11',
    [
      'Length: 12 ft 6 in; Type: Inflatable; Max load: 140 kg',
      'Lungime: 3,81 m; Tip: Gonflabilă; Sarcină maximă: 140 kg',
    ],
    [
      'A pointed nose and longer hull make distance paddling easier.',
      'Vârful ascuțit și coca mai lungă te ajută să parcurgi mai ușor distanțe mari.',
    ]],
  ['surfboards', 'surfboard', 'Drumlin', ['Drumlin Soft 8\'0 foam surfboard', 'Placă de surf din spumă Drumlin Soft 8\'0'], 2500, 32000, 8, '#FFD23F', '#2C62F0', '2025-06-15',
    [
      'Length: 8 ft 0 in; Volume: 80 L; Fins: 3 soft',
      'Lungime: 2,44 m; Volum: 80 L; Derive: 3, flexibile',
    ],
    [
      'A big soft-top that catches small waves early. Good for first lessons.',
      'O placă mare și moale, care prinde devreme valurile mici. Bună pentru primele lecții.',
    ]],
  ['surfboards', 'surfboard', 'Quillet', ['Quillet Fish 5\'10 surfboard', 'Placă de surf Quillet Fish 5\'10'], 3000, 52000, 4, '#FF6F59', '#43308F', '2026-04-05',
    [
      'Length: 5 ft 10 in; Volume: 34 L; Fins: Twin',
      'Lungime: 1,78 m; Volum: 34 L; Derive: 2',
    ],
    [
      'A short, wide board that stays quick in weak surf.',
      'O placă scurtă și lată, care rămâne rapidă și pe valuri slabe.',
    ]],
  ['surfboards', 'surfboard', 'Drumlin', ['Drumlin Log 9\'2 longboard', 'Placă de surf longboard Drumlin Log 9\'2'], 3500, 68000, 3, '#EDE6D6', '#D64933', '2025-03-30',
    [
      'Length: 9 ft 2 in; Volume: 72 L; Fins: Single',
      'Lungime: 2,79 m; Volum: 72 L; Derive: Una singură',
    ],
    [
      'A classic longboard for smooth, slow-rolling waves.',
      'Un longboard clasic, pentru valuri line și lungi.',
    ]],

  ['tents', 'tent', 'Tarnby', ['Tarnby Bivvy 2 tent', 'Cort Tarnby Bivvy 2'], 1800, 26000, 10, '#B4DB3C', '#E4572E', '2025-03-18',
    [
      'Sleeps: 2; Weight: 2.1 kg; Seasons: 3',
      'Locuri: 2; Greutate: 2,1 kg; Anotimpuri: 3',
    ],
    [
      'A light dome tent that two people can pitch in a few minutes.',
      'Un cort ușor, tip iglu, pe care două persoane îl montează în câteva minute.',
    ]],
  ['tents', 'tent', 'Tarnby', ['Tarnby Family 4 tent', 'Cort de familie Tarnby Family 4'], 3000, 45000, 6, '#F28C28', '#2F4B9B', '2025-07-02',
    [
      'Sleeps: 4; Weight: 7.8 kg; Standing height: 190 cm',
      'Locuri: 4; Greutate: 7,8 kg; Înălțime interioară: 190 cm',
    ],
    [
      'A roomy tent with a porch and enough height to stand up in.',
      'Un cort încăpător, cu vestibul și destul de înalt cât să stai în picioare.',
    ]],
  ['tents', 'tent', 'Pellworth', ['Pellworth Alpine 2 four-season tent', 'Cort pentru patru anotimpuri Pellworth Alpine 2'], 3400, 62000, 4, '#D7263D', '#FFD166', '2024-10-28',
    [
      'Sleeps: 2; Weight: 3.2 kg; Seasons: 4',
      'Locuri: 2; Greutate: 3,2 kg; Anotimpuri: 4',
    ],
    [
      'A strong, low tent built for wind and snow.',
      'Un cort scund și rezistent, făcut pentru vânt și zăpadă.',
    ]],
  ['backpacks', 'backpack', 'Varnholt', ['Varnholt Haul 65 backpack', 'Rucsac Varnholt Haul 65'], 1200, 21000, 12, '#C2452D', '#F2C14E', '2025-02-08',
    [
      'Volume: 65 L; Back length: Adjustable; Rain cover: Included',
      'Volum: 65 L; Lungimea spatelui: Reglabilă; Husă de ploaie: Inclusă',
    ],
    [
      'A trekking pack for trips of several nights.',
      'Un rucsac de drumeție pentru ture de mai multe nopți.',
    ]],
  ['backpacks', 'backpack', 'Varnholt', ['Varnholt Day 28 backpack', 'Rucsac Varnholt Day 28'], 700, 11000, 15, '#5E60CE', '#B4DB3C', '2026-05-12',
    [
      'Volume: 28 L; Weight: 900 g; Hydration sleeve: Yes',
      'Volum: 28 L; Greutate: 900 g; Buzunar pentru rezervor de apă: Da',
    ],
    [
      'A compact day pack with a ventilated back panel.',
      'Un rucsac compact de o zi, cu spate aerisit.',
    ]],
  ['backpacks', 'backpack', 'Pellworth', ['Pellworth Kid Carrier pack', 'Rucsac port-bebe Pellworth Kid Carrier'], 1500, 24000, 5, '#2E86DE', '#FF7F50', '2025-08-09',
    [
      'Child weight: Up to 18 kg; Sunshade: Included; Storage: 20 L',
      'Greutatea copilului: Până la 18 kg; Parasolar: Inclus; Spațiu de depozitare: 20 L',
    ],
    [
      'A framed carrier for taking a small child on a walk.',
      'Un rucsac cu cadru în care îți iei copilul mic la plimbare.',
    ]],

  ['bikes', 'bike', 'Zephrin', ['Zephrin Town city bike', 'Bicicletă de oraș Zephrin Town'], 2500, 55000, 14, '#2C62F0', '#FFC72E', '2025-04-12',
    [
      'Gears: 7; Frame sizes: S to L; Lock: Included',
      'Viteze: 7; Mărimi de cadru: S–L; Antifurt: Inclus',
    ],
    [
      'An upright bike with mudguards, a rack and lights.',
      'O bicicletă cu poziție dreaptă, cu aripi, portbagaj și lumini.',
    ]],
  ['bikes', 'bike', 'Okapo', ['Okapo Scree hardtail mountain bike', 'Bicicletă de munte hardtail Okapo Scree'], 4500, 110000, 8, '#F0472E', '#F4F4EF', '2025-09-01',
    [
      'Gears: 12; Fork travel: 120 mm; Wheels: 29 in',
      'Viteze: 12; Cursa furcii: 120 mm; Roți: 29 inch',
    ],
    [
      'A front-suspension mountain bike for forest tracks and blue trails.',
      'O bicicletă de munte cu suspensie față, pentru drumuri forestiere și trasee albastre.',
    ]],
  ['bikes', 'bike', 'Zephrin', ['Zephrin Current e-bike', 'Bicicletă electrică Zephrin Current'], 6500, 260000, 5, '#F7F3E9', '#8E44AD', '2026-06-20',
    [
      'Range: Up to 80 km; Motor: 250 W; Charger: Included',
      'Autonomie: Până la 80 km; Motor: 250 W; Încărcător: Inclus',
    ],
    [
      'An electric city bike that takes the work out of hills and headwinds.',
      'O bicicletă electrică de oraș, cu care dealurile și vântul din față nu mai sunt o problemă.',
    ]],
  ['bikes', 'bike', 'Quillet', ['Quillet Sprout kids bike 20', 'Bicicletă pentru copii Quillet Sprout 20'], 1200, 18000, 8, '#FF4F9A', '#FFE156', '2025-05-06',
    [
      'Wheels: 20 in; Ages: 6 to 9; Gears: 6',
      'Roți: 20 inch; Vârstă: 6–9 ani; Viteze: 6',
    ],
    [
      'A light children\'s bike with easy-reach brakes.',
      'O bicicletă ușoară pentru copii, cu manete de frână ușor de strâns.',
    ]],
  ['skateboards', 'skateboard', 'Drumlin', ['Drumlin Curb 8.0 skateboard', 'Skateboard Drumlin Curb 8.0'], 800, 8000, 12, '#FFC72E', '#D7263D', '2025-01-25',
    [
      'Deck width: 8.0 in; Wheels: 52 mm; Hardness: 99A',
      'Lățimea plăcii: 8,0 inch; Roți: 52 mm; Duritate: 99A',
    ],
    [
      'A standard popsicle deck for the skate park.',
      'Un skateboard clasic, cu placă popsicle, pentru skatepark.',
    ]],
  ['skateboards', 'skateboard', 'Drumlin', ['Drumlin Coast longboard', 'Longboard Drumlin Coast'], 1100, 13000, 7, '#48BFE3', '#F25C54', '2025-10-03',
    [
      'Length: 102 cm; Wheels: 70 mm; Hardness: 78A',
      'Lungime: 102 cm; Roți: 70 mm; Duritate: 78A',
    ],
    [
      'A long board with soft wheels for relaxed cruising.',
      'O placă lungă cu roți moi, pentru plimbări relaxate.',
    ]],
  ['skateboards', 'skateboard', 'Quillet', ['Quillet Pocket cruiser', 'Skateboard cruiser Quillet Pocket'], 700, 7000, 2, '#9B5DE5', '#F9C80E', '2026-07-14',
    [
      'Length: 57 cm; Wheels: 59 mm; Hardness: 78A',
      'Lungime: 57 cm; Roți: 59 mm; Duritate: 78A',
    ],
    [
      'A small plastic cruiser that fits in a backpack.',
      'Un cruiser mic din plastic, care încape în rucsac.',
    ]],
]

const slug = (name: string): string =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const localized = ([en, ro]: Text): Localized => ({ en, ro })

const specList = ([en, ro]: Text): Product['specs'] => {
  const romanian = ro.split('; ')
  return en.split('; ').map((pair, i) => {
    const [label = '', value = ''] = pair.split(': ')
    const [labelRo = '', valueRo = ''] = (romanian[i] ?? '').split(': ')
    return { label: { en: label, ro: labelRo }, value: { en: value, ro: valueRo } }
  })
}

export function seedCatalogue(): Catalogue {
  const categories: Category[] = []
  const subcategories: Subcategory[] = []
  for (const [name, line, names] of CATEGORIES) {
    const categoryId = `cat-${slug(name[0])}`
    categories.push({ id: categoryId, slug: slug(name[0]), name: localized(name), line })
    for (const sub of names) {
      subcategories.push({ id: `sub-${slug(sub[0])}`, slug: slug(sub[0]), name: localized(sub), categoryId })
    }
  }
  const products = PRODUCTS.map(
    ([sub, shape, brand, name, dailyRate, replacementValue, capacity, main, accent, created, specs, description]): Product => ({
      id: `prd-${slug(name[0])}`,
      slug: slug(name[0]),
      name: localized(name),
      brand,
      description: localized(description),
      specs: specList(specs),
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
