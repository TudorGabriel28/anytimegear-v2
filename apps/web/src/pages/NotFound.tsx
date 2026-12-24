import { LinkButton } from '../ui/Button.tsx'
import { EmptyState } from '../ui/States.tsx'
import { useDocumentTitle } from '../ui/useDocumentTitle.ts'

export default function NotFound() {
  useDocumentTitle('Page not found')
  return (
    <div className="wrap page">
      <h1 style={{ marginBottom: 32 }}>Out of bounds</h1>
      <EmptyState title="There is no page at this address" action={<>
        <LinkButton to="/">Go to the home page</LinkButton>
        <LinkButton to="/gear" variant="secondary">Browse gear</LinkButton>
      </>}>
        Check the link, or start again from the home page.
      </EmptyState>
    </div>
  )
}
