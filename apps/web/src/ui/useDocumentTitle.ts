import { useEffect } from 'react'

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · AnytimeGear` : 'AnytimeGear · Sports gear rental by the day'
  }, [title])
}
