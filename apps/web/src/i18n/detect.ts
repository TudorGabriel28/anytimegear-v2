import { LANGUAGES, type Language } from '@anytimegear/core'

export const LANGUAGE_KEY = 'anytimegear.lang'
const isLanguage = (value: unknown): value is Language => LANGUAGES.includes(value as Language)

/** The saved choice, else the first of the browser's languages that we have, else English. */
export function detectLanguage(saved: unknown, preferred: readonly string[]): Language {
  if (isLanguage(saved)) return saved
  return preferred.map((l) => l.slice(0, 2).toLowerCase()).find(isLanguage) ?? 'en'
}

export function initialLanguage(): Language {
  let saved: string | null = null
  try { saved = localStorage.getItem(LANGUAGE_KEY) } catch { /* storage blocked: use the browser's */ }
  return detectLanguage(saved, navigator.languages)
}
