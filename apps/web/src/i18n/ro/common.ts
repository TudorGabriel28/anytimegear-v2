import type { common as en } from '../en/common.ts'
import { plural } from '../format.ts'

export const common: typeof en = {
  meta: {
    title: 'AnytimeGear · Echipament sportiv de închiriat cu ziua',
    description: 'Închiriază echipament sportiv cu ziua: teren, zăpadă, apă, drumeție și pe roți. Vezi ce e liber în zilele tale, rezervă online și plătești la ridicare.',
  },
  language: 'Limba',

  cancel: 'Anulează',
  save: 'Salvează',
  saveChanges: 'Salvează modificările',
  delete: 'Șterge',
  edit: 'Editează',
  add: 'Adaugă',
  create: 'Creează',
  close: 'Închide',
  dismiss: 'Închide',
  retry: 'Încearcă din nou',
  back: 'Înapoi',
  apply: 'Aplică',
  remove: 'Scoate',
  show: 'Arată',
  hide: 'Ascunde',
  search: 'Caută',
  clearAll: 'Șterge tot',
  optional: 'opțional',
  loading: 'Se încarcă',
  today: 'Azi',
  total: 'Total',
  perDay: 'pe zi',
  somethingWrong: 'Ceva n-a mers. Încearcă din nou.',
  didNotLoad: 'Nu s-a încărcat',

  itemCount: (n) => plural('ro', n, { one: 'produs', few: 'produse', other: 'de produse' }),
  unitCount: (n) => plural('ro', n, { one: 'bucată', few: 'bucăți', other: 'de bucăți' }),

  quantity: 'Cantitate',
  oneFewer: 'Cu una mai puțin',
  oneMore: 'Cu una în plus',

  dates: 'Perioada',
  chooseDates: 'Alege datele',
  clearDates: 'Șterge datele',
  periodWithDays: (period, days) => `${period} · ${days}`,
  calendarFor: (label) => `${label}: calendar`,
  previousMonth: 'Luna anterioară',
  nextMonth: 'Luna următoare',
  pickFirstDay: 'Alege prima zi',
  pickLastDay: 'Acum alege ultima zi (aceeași zi dacă închiriezi o singură zi)',

  allGear: 'Tot echipamentul',
  browseGear: 'Vezi echipamentul',
  goHome: 'Mergi la prima pagină',
  myRentals: 'Închirierile mele',
  staffDesk: 'Administrare',
  signIn: 'Intră în cont',
  signOut: 'Ieși din cont',
  about: 'Despre noi',

  lines: { yellow: 'Galben', sky: 'Bleu', blue: 'Albastru', lime: 'Verde lime', red: 'Roșu' },
  shapes: {
    basketball: 'Minge de baschet', 'soccer-ball': 'Minge de fotbal', football: 'Minge de fotbal american', 'tennis-racket': 'Rachetă de tenis',
    skis: 'Schiuri și bețe', snowboard: 'Snowboard', helmet: 'Cască de schi', kayak: 'Caiac', paddleboard: 'Placă SUP',
    surfboard: 'Placă de surf', tent: 'Cort', backpack: 'Rucsac', bike: 'Bicicletă de munte', skateboard: 'Skateboard',
  },
}
