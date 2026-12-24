import { useI18n } from '../i18n/index.tsx'
import { LinkButton } from '../ui/Button.tsx'
import { EmptyState } from '../ui/States.tsx'
import { useDocumentTitle } from '../ui/useDocumentTitle.ts'

export default function NotFound() {
  const { t } = useI18n()
  useDocumentTitle(t.shop.notFound.documentTitle)
  return (
    <div className="wrap page">
      <h1 style={{ marginBottom: 32 }}>{t.shop.notFound.heading}</h1>
      <EmptyState title={t.shop.notFound.title} action={<>
        <LinkButton to="/">{t.common.goHome}</LinkButton>
        <LinkButton to="/gear" variant="secondary">{t.common.browseGear}</LinkButton>
      </>}>
        {t.shop.notFound.body}
      </EmptyState>
    </div>
  )
}
