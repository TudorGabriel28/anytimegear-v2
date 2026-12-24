import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/anybody/standard.css'
import '@fontsource-variable/instrument-sans'
import './styles/tokens.css'
import './styles/base.css'
import { App } from './App.tsx'
import { initialLanguage } from './i18n/detect.ts'

// Before the first paint. The CSP forbids inline scripts, so this cannot sit in index.html.
document.documentElement.lang = initialLanguage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
