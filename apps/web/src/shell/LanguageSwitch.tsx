import { LANGUAGES, type Language } from '@anytimegear/core'
import { useI18n } from '../i18n/index.tsx'
import s from './Header.module.css'

/** Each language is named in itself, whatever the page is in. */
const NAMES: Record<Language, string> = { en: 'English', ro: 'Română' }

export function LanguageSwitch() {
  const { lang, setLang, t } = useI18n()
  return (
    <div className={s.languages} role="group" aria-label={t.common.language}>
      {LANGUAGES.map((code) => (
        <button key={code} type="button" lang={code} aria-label={NAMES[code]} aria-pressed={code === lang} onClick={() => setLang(code)}>
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
