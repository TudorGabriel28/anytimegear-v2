import type { Role, User } from '@anytimegear/core'
import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { api } from '../api/index.ts'
import { useI18n } from '../i18n/index.tsx'
import { keys } from '../api/queries.ts'
import { LinkButton } from '../ui/Button.tsx'
import { EmptyState, ErrorState, Skeleton } from '../ui/States.tsx'
import { signInPath } from './next.ts'

export function useSession(): { user: User | null; loading: boolean; error: Error | null; retry: () => void } {
  const q = useQuery({ queryKey: keys.me, queryFn: () => api.me() })
  return { user: q.data ?? null, loading: q.isPending, error: q.data === undefined ? q.error : null, retry: () => void q.refetch() }
}

export function RequireAuth({ role, children }: { role?: Role; children: ReactNode }) {
  const { t } = useI18n()
  const { user, loading, error, retry } = useSession()
  const location = useLocation()
  if (loading) return <div className="wrap page"><Skeleton height={48} width={280} /><Skeleton height={240} /></div>
  if (error) return <div className="wrap page"><ErrorState error={error} onRetry={retry} /></div>
  if (!user) return <Navigate replace to={signInPath(location.pathname + location.search)} />
  if (role && user.role !== role) {
    return (
      <div className="wrap page">
        <EmptyState title={t.shop.staffOnly.title} action={<LinkButton to="/">{t.common.goHome}</LinkButton>}>
          {t.shop.staffOnly.body(user.email)}
        </EmptyState>
      </div>
    )
  }
  return children
}
