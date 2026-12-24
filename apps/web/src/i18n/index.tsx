import { GearError, localize, translate, type Language, type Localized, type MessageRef } from '@anytimegear/core'
import { createContext, use, useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { initialLanguage, LANGUAGE_KEY } from './detect.ts'
import { en } from './en/index.ts'
import { formats, type Format } from './format.ts'
import { ro } from './ro/index.ts'

/** Romanian is typed against English, so a missing translation is a compile error. */
const dictionaries: Record<Language, typeof en> = { en, ro }

interface I18n {
  lang: Language
  setLang: (lang: Language) => void
  /** Interface text: `t.shop.addToBag`, `t.common.itemCount(3)`. */
  t: typeof en
  /** Dates, money and counts in the current language. */
  f: Format
  /** Shop content written in both languages. */
  l: (text: Localized) => string
  /** Errors from the core package. */
  m: (message: MessageRef) => string
}

const Context = createContext<I18n | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState(initialLanguage)
  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.querySelector('meta[name="description"]')?.setAttribute('content', dictionaries[lang].common.meta.description)
  }, [lang])
  const setLang = useCallback((next: Language) => {
    set(next)
    try { localStorage.setItem(LANGUAGE_KEY, next) } catch { /* kept for this visit only */ }
  }, [])
  const value = useMemo<I18n>(() => ({
    lang,
    setLang,
    t: dictionaries[lang],
    f: formats[lang],
    l: (text) => localize(text, lang),
    m: (message) => translate(message, lang),
  }), [lang, setLang])
  return <Context value={value}>{children}</Context>
}

export function useI18n(): I18n {
  const value = use(Context)
  if (!value) throw new Error('useI18n needs a LanguageProvider above it')
  return value
}

/** The message for a whole failed request, in the current language. */
export function useErrorText(): (error: unknown) => string {
  const { m, t } = useI18n()
  return useCallback((error) => (error instanceof GearError ? m(error.ref) : t.common.somethingWrong), [m, t])
}

/** The translated message for one input, for the `error` prop of Field and Input. */
export function useFieldError(): (error: unknown, path: string) => string | undefined {
  const { m } = useI18n()
  return useCallback((error, path) => {
    const ref = error instanceof GearError ? error.fields?.[path] : undefined
    return ref && m(ref)
  }, [m])
}
