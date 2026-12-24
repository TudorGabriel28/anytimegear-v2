import { useRouteError } from 'react-router'
import { Button, LinkButton } from '../ui/Button.tsx'
import { EmptyState } from '../ui/States.tsx'
import { useDocumentTitle } from '../ui/useDocumentTitle.ts'

export function RouteError() {
  const error = useRouteError()
  useDocumentTitle('Something broke')
  console.error(error)
  return (
    <div className="wrap page">
      <EmptyState title="Something broke on this page" action={<>
        <Button onClick={() => window.location.reload()}>Reload the page</Button>
        <LinkButton variant="secondary" to="/" reloadDocument>Go to the home page</LinkButton>
      </>}>
        Reloading usually fixes it. Your bag is saved in this browser.
      </EmptyState>
    </div>
  )
}
