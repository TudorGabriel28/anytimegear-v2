/**
 * Every error and validation text, in both languages. Messages travel as `{ key, params }` (MessageRef)
 * and are turned into words by `translate`, in the reader's language.
 * Each entry is a whole sentence: never join translated fragments.
 */
import { localize, type Language, type MessageRef } from './i18n.ts'

/** Params as a text sees them: localised values have already been picked. */
type Values = Record<string, string | number>
type Text = string | ((values: Values) => string)

type Forms = { one: string; few: string; other: string }
const rules = { en: new Intl.PluralRules('en'), ro: new Intl.PluralRules('ro') }

/** "#" stands for the number. Romanian uses `one`, `few` (0, 2 to 19) and `other` (20 de ...). */
function plural(lang: Language, count: number | string | undefined, forms: Forms): string {
  const n = Number(count)
  const category = rules[lang].select(n)
  const form = category === 'one' || category === 'few' ? forms[category] : forms.other
  return form.replace('#', String(n))
}

const days = {
  en: (n: Values[string] | undefined) => plural('en', n, { one: '# day', few: '# days', other: '# days' }),
  ro: (n: Values[string] | undefined) => plural('ro', n, { one: '# zi', few: '# zile', other: '# de zile' }),
}
const characters = {
  en: (n: Values[string] | undefined) => plural('en', n, { one: '# character', few: '# characters', other: '# characters' }),
  ro: (n: Values[string] | undefined) => plural('ro', n, { one: '# caracter', few: '# caractere', other: '# de caractere' }),
}

const en = {
  generic: 'Something went wrong. Try again.',
  network: 'We could not reach the shop. Check your connection and try again.',
  demoInternal: 'Something went wrong in the demo shop. Reload the page and try again.',
  internal: 'Something went wrong on our side. Try again in a moment.',
  tooManyRequests: 'Too many requests. Wait a minute and try again.',
  badRequest: 'That request could not be read. Reload the page and try again.',
  crossSite: 'This request came from another site, so it was blocked.',
  nothingHere: 'There is nothing at that address.',
  'form.invalid': 'Check the form and try again.',
  'text.tooLong': (v) => `Use ${characters.en(v.max)} or fewer.`,

  'email.required': 'Enter your email address.',
  'email.tooLong': 'That email address is too long.',
  'email.invalid': 'Enter an email address like name@example.com.',
  'email.taken': 'That email already has an account. Sign in instead.',
  'password.choose': 'Choose a password.',
  'password.required': 'Enter your password.',
  'password.tooShort': (v) => `Use at least ${characters.en(v.min)}.`,
  'password.tooLong': (v) => `Use ${characters.en(v.max)} or fewer.`,
  'password.weak': 'Add an uppercase letter, a lowercase letter, a number and a symbol.',
  'firstName.required': 'Enter your first name.',
  'lastName.required': 'Enter your last name.',
  'phone.required': 'Enter your phone number.',
  'phone.tooLong': 'That phone number is too long.',
  'phone.invalid': 'Enter 7 to 15 digits, with an optional + in front.',

  'auth.signIn': 'Sign in to continue.',
  'auth.staffOnly': 'Only shop staff can do that.',
  'auth.mismatch': 'That email and password do not match. Check both and try again.',

  'item.required': 'Choose an item.',
  'item.idTooLong': 'That id is too long.',
  'quantity.invalid': 'Choose a quantity of 1 or more.',
  'bag.empty': 'Your bag is empty. Add some gear first.',
  'bag.tooManyLines': (v) => `Reserve ${v.max} lines or fewer at a time.`,
  'bag.gone': 'Something in your bag is no longer offered. Remove it and try again.',
  'stock.none': (v) => `${v.product} is fully booked for those dates. Pick other dates or remove it.`,
  'stock.short': (v) => `Only ${v.count} of ${v.product} free for those dates. Lower the quantity or pick other dates.`,

  'date.required': 'Pick a date.',
  'date.invalid': 'Pick a valid date.',
  'period.required': 'Pick your dates.',
  'period.endBeforeStart': 'Pick an end date on or after the start date.',
  'period.tooLong': (v) => `Rent for ${days.en(v.max)} or fewer.`,
  'period.startPast': 'Pick a start date of today or later.',
  'period.tooFarAhead': (v) => `Pick dates within the next ${days.en(v.days)}.`,
  'availability.days': (v) => `Ask for 1 to ${days.en(v.max)}.`,

  'cancel.started': 'Only rentals that have not started can be cancelled. Contact the shop.',
  'return.notOut': 'Only gear that is out or overdue can be marked returned.',
  'delete.productBooked': 'This product has open rentals. Wait until they are returned, or set its units to 0 to stop new bookings.',
  'delete.categoryNotEmpty': 'This category still has subcategories. Delete or move them first.',
  'delete.subcategoryNotEmpty': 'This subcategory still has products. Delete or move them first.',

  'notFound.product': 'We could not find that product.',
  'notFound.category': 'We could not find that category.',
  'notFound.subcategory': 'We could not find that subcategory.',
  'notFound.rental': 'We could not find that rental.',
  'notFound.customer': 'We could not find that customer.',

  'productName.en': 'Enter the product name in English.',
  'productName.ro': 'Enter the product name in Romanian.',
  'description.en': 'Enter the description in English.',
  'description.ro': 'Enter the description in Romanian.',
  'specLabel.en': 'Enter the spec label in English.',
  'specLabel.ro': 'Enter the spec label in Romanian.',
  'specValue.en': 'Enter the spec value in English.',
  'specValue.ro': 'Enter the spec value in Romanian.',
  'categoryName.en': 'Enter the category name in English.',
  'categoryName.ro': 'Enter the category name in Romanian.',
  'subcategoryName.en': 'Enter the subcategory name in English.',
  'subcategoryName.ro': 'Enter the subcategory name in Romanian.',
  'brand.required': 'Enter a brand.',
  'brand.tooLong': 'That brand is too long.',
  'specs.list': 'Add the specs as a list.',
  'specs.tooMany': (v) => `Add ${v.max} specs or fewer.`,
  'dailyRate.invalid': 'Enter a daily rate above zero.',
  'replacementValue.invalid': 'Enter a replacement value of zero or more.',
  'capacity.invalid': 'Enter how many units you own (0 or more).',
  'subcategory.choose': 'Choose a subcategory from the list.',
  'category.choose': 'Choose a category from the list.',
  'shape.invalid': 'Choose a model shape.',
  'color.required': 'Pick a colour.',
  'color.invalid': 'Use a colour like #2C62F0.',
  'colors.two': 'Pick two colours.',
  'line.invalid': 'Choose a line colour.',

  'filter.tooLong': 'That filter is too long.',
  'search.tooLong': (v) => `Search with ${characters.en(v.max)} or fewer.`,
  'price.number': 'Enter a price as a number.',
  'price.negative': 'Enter a price of zero or more.',
  'brands.tooMany': (v) => `Choose ${v.max} brands or fewer.`,
  'sort.invalid': 'Choose a sort order from the list.',
} satisfies Record<string, Text>

export type MessageKey = keyof typeof en

const ro: Record<MessageKey, Text> = {
  generic: 'Ceva n-a mers. Încearcă din nou.',
  network: 'Nu ne putem conecta la magazin. Verifică conexiunea la internet și încearcă din nou.',
  demoInternal: 'Ceva n-a mers în magazinul demonstrativ. Reîncarcă pagina și încearcă din nou.',
  internal: 'Ceva n-a mers la noi. Încearcă din nou în câteva momente.',
  tooManyRequests: 'Prea multe cereri. Așteaptă un minut și încearcă din nou.',
  badRequest: 'Cererea nu a putut fi citită. Reîncarcă pagina și încearcă din nou.',
  crossSite: 'Cererea a venit de pe alt site, așa că a fost blocată.',
  nothingHere: 'Nu există nimic la această adresă.',
  'form.invalid': 'Verifică formularul și încearcă din nou.',
  'text.tooLong': (v) => `Folosește cel mult ${characters.ro(v.max)}.`,

  'email.required': 'Scrie adresa ta de e-mail.',
  'email.tooLong': 'Adresa de e-mail este prea lungă.',
  'email.invalid': 'Scrie o adresă de e-mail de forma nume@exemplu.ro.',
  'email.taken': 'Există deja un cont cu această adresă de e-mail. Autentifică-te.',
  'password.choose': 'Alege o parolă.',
  'password.required': 'Scrie parola.',
  'password.tooShort': (v) => `Folosește cel puțin ${characters.ro(v.min)}.`,
  'password.tooLong': (v) => `Folosește cel mult ${characters.ro(v.max)}.`,
  'password.weak': 'Adaugă o literă mare, o literă mică, o cifră și un simbol.',
  'firstName.required': 'Scrie prenumele tău.',
  'lastName.required': 'Scrie numele tău de familie.',
  'phone.required': 'Scrie numărul tău de telefon.',
  'phone.tooLong': 'Numărul de telefon este prea lung.',
  'phone.invalid': 'Scrie între 7 și 15 cifre, eventual cu + în față.',

  'auth.signIn': 'Autentifică-te ca să continui.',
  'auth.staffOnly': 'Doar angajații magazinului pot face asta.',
  'auth.mismatch': 'Adresa de e-mail și parola nu se potrivesc. Verifică-le și încearcă din nou.',

  'item.required': 'Alege un produs.',
  'item.idTooLong': 'Identificatorul este prea lung.',
  'quantity.invalid': 'Alege cel puțin o bucată.',
  'bag.empty': 'Coșul tău este gol. Adaugă mai întâi echipament.',
  'bag.tooManyLines': (v) =>
    `Poți rezerva cel mult ${plural('ro', v.max, { one: '# produs', few: '# produse', other: '# de produse' })} odată.`,
  'bag.gone': 'Un produs din coș nu mai este disponibil pentru închiriere. Scoate-l și încearcă din nou.',
  'stock.none': (v) => `Pentru datele alese nu mai avem nicio bucată din „${v.product}”. Alege alte date sau scoate produsul din coș.`,
  'stock.short': (v) => {
    const free = plural('ro', v.count, {
      one: 'mai este liberă doar # bucată',
      few: 'mai sunt libere doar # bucăți',
      other: 'mai sunt libere doar # de bucăți',
    })
    return `Pentru datele alese, din „${v.product}” ${free}. Micșorează cantitatea sau alege alte date.`
  },

  'date.required': 'Alege o dată.',
  'date.invalid': 'Alege o dată validă.',
  'period.required': 'Alege datele.',
  'period.endBeforeStart': 'Data de returnare nu poate fi înaintea datei de ridicare.',
  'period.tooLong': (v) => `Poți închiria pentru cel mult ${days.ro(v.max)}.`,
  'period.startPast': 'Alege o dată de ridicare începând de azi.',
  'period.tooFarAhead': (v) => `Alege date din următoarele ${days.ro(v.days)}.`,
  'availability.days': (v) => `Poți cere între 1 și ${days.ro(v.max)}.`,

  'cancel.started': 'Poți anula doar închirierile care nu au început încă. Contactează magazinul.',
  'return.notOut': 'Poți marca drept returnat doar echipamentul aflat la client sau întârziat.',
  'delete.productBooked':
    'Acest produs are închirieri în curs. Așteaptă returnarea echipamentului sau setează numărul de bucăți la 0 ca să oprești rezervările noi.',
  'delete.categoryNotEmpty': 'Această categorie încă are subcategorii. Șterge-le sau mută-le mai întâi.',
  'delete.subcategoryNotEmpty': 'Această subcategorie încă are produse. Șterge-le sau mută-le mai întâi.',

  'notFound.product': 'Nu am găsit acest produs.',
  'notFound.category': 'Nu am găsit această categorie.',
  'notFound.subcategory': 'Nu am găsit această subcategorie.',
  'notFound.rental': 'Nu am găsit această închiriere.',
  'notFound.customer': 'Nu am găsit acest client.',

  'productName.en': 'Scrie numele produsului în engleză.',
  'productName.ro': 'Scrie numele produsului în română.',
  'description.en': 'Scrie descrierea în engleză.',
  'description.ro': 'Scrie descrierea în română.',
  'specLabel.en': 'Scrie numele specificației în engleză.',
  'specLabel.ro': 'Scrie numele specificației în română.',
  'specValue.en': 'Scrie valoarea specificației în engleză.',
  'specValue.ro': 'Scrie valoarea specificației în română.',
  'categoryName.en': 'Scrie numele categoriei în engleză.',
  'categoryName.ro': 'Scrie numele categoriei în română.',
  'subcategoryName.en': 'Scrie numele subcategoriei în engleză.',
  'subcategoryName.ro': 'Scrie numele subcategoriei în română.',
  'brand.required': 'Scrie marca.',
  'brand.tooLong': 'Numele mărcii este prea lung.',
  'specs.list': 'Adaugă specificațiile sub formă de listă.',
  'specs.tooMany': (v) =>
    `Adaugă cel mult ${plural('ro', v.max, { one: '# specificație', few: '# specificații', other: '# de specificații' })}.`,
  'dailyRate.invalid': 'Scrie un preț pe zi mai mare decât zero.',
  'replacementValue.invalid': 'Scrie o valoare de înlocuire de cel puțin zero.',
  'capacity.invalid': 'Scrie câte bucăți ai (0 sau mai multe).',
  'subcategory.choose': 'Alege o subcategorie din listă.',
  'category.choose': 'Alege o categorie din listă.',
  'shape.invalid': 'Alege forma modelului.',
  'color.required': 'Alege o culoare.',
  'color.invalid': 'Scrie o culoare de forma #2C62F0.',
  'colors.two': 'Alege două culori.',
  'line.invalid': 'Alege culoarea liniei.',

  'filter.tooLong': 'Filtrul este prea lung.',
  'search.tooLong': (v) => `Caută folosind cel mult ${characters.ro(v.max)}.`,
  'price.number': 'Scrie prețul ca număr.',
  'price.negative': 'Scrie un preț de cel puțin zero.',
  'brands.tooMany': (v) => `Alege cel mult ${plural('ro', v.max, { one: '# marcă', few: '# mărci', other: '# de mărci' })}.`,
  'sort.invalid': 'Alege o ordine de sortare din listă.',
}

export const messages: Record<Language, Record<MessageKey, Text>> = { en, ro }

/** Builds a MessageRef with a key that is checked against the dictionary. */
export const msg = (key: MessageKey, params?: MessageRef['params']): MessageRef => (params ? { key, params } : { key })

/** Unknown keys (say, from a newer server) read as a general failure instead of crashing. */
export function translate(message: MessageRef, lang: Language): string {
  const dictionary = messages[lang] ?? messages.en
  const key = message?.key
  const entry = typeof key === 'string' && Object.hasOwn(dictionary, key) ? dictionary[key as MessageKey] : dictionary.generic
  if (typeof entry === 'string') return entry
  const values: Values = {}
  for (const [name, value] of Object.entries(message.params ?? {})) {
    values[name] = typeof value === 'object' ? localize(value, lang) : value
  }
  return entry(values)
}
