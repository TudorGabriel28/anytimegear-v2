/** Languages, bilingual content and message references. The texts themselves live in messages.ts and the web app. */
export const LANGUAGES = ['en', 'ro'] as const
export type Language = (typeof LANGUAGES)[number]

/** Shop content that staff write in both languages. */
export type Localized = Record<Language, string>

/** A message sent as data, so the reader's language is chosen where it is shown. */
export interface MessageRef {
  key: string
  params?: Record<string, string | number | Localized>
}

export const localize = (text: Localized, lang: Language): string => text[lang] || text.en

/** For matching: lower case, no diacritics, so "bicicleta" finds "bicicletă". */
export const fold = (text: string): string =>
  text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
