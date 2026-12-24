import { useEffect, useState } from 'react'
import { useRouteError } from 'react-router'
import { useI18n } from '../i18n/index.tsx'
import { ChunkError, mayReload, reloadForChunk } from '../lazy.ts'
import { Button, LinkButton } from '../ui/Button.tsx'
import { EmptyState, Skeleton } from '../ui/States.tsx'
import { useDocumentTitle } from '../ui/useDocumentTitle.ts'

export function RouteError() {
  const { t } = useI18n()
  const error = useRouteError()
  useDocumentTitle(t.shop.routeError.documentTitle)
  console.error(error)
  // A page that did not download (often after a new deployment) gets one reload before we say so.
  // Here rather than in the loader: by now the address bar shows the page that was asked for.
  const [reloading] = useState(() => error instanceof ChunkError && mayReload())
  useEffect(() => { if (reloading) reloadForChunk() }, [reloading])
  if (reloading) return <div className="wrap page"><Skeleton height={320} /></div>
  return (
    <div className="wrap page">
      <EmptyState title={t.shop.routeError.title} action={<>
        <Button onClick={() => window.location.reload()}>{t.shop.routeError.reload}</Button>
        <LinkButton variant="secondary" to="/" reloadDocument>{t.common.goHome}</LinkButton>
      </>}>
        {t.shop.routeError.body}
      </EmptyState>
    </div>
  )
}
