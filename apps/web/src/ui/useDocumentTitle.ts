import { useEffect } from 'react'
import { useI18n } from '../i18n/index.tsx'

export function useDocumentTitle(title?: string) {
  const { t } = useI18n()
  const fallback = t.common.meta.title
  useEffect(() => {
    document.title = title ? `${title} · AnytimeGear` : fallback
  }, [title, fallback])
}
