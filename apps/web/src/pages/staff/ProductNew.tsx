import { useNavigate } from 'react-router'
import { useCategories, useCreateProduct } from '../../api/queries.ts'
import { useI18n } from '../../i18n/index.tsx'
import { PageTitle } from '../../ui/PageTitle.tsx'
import { ErrorState, Skeleton } from '../../ui/States.tsx'
import { useToast } from '../../ui/Toast.tsx'
import { emptyDraft } from './productDraft.ts'
import { ProductForm } from './ProductForm.tsx'
import { StaffNav } from './StaffNav.tsx'

export default function ProductNew() {
  const categories = useCategories()
  const create = useCreateProduct()
  const navigate = useNavigate()
  const toast = useToast()
  const { t, l } = useI18n()
  const words = t.staff.form

  return (
    <div className="wrap page">
      <PageTitle title={words.newTitle} />
      <StaffNav />
      {categories.data ? (
        <ProductForm initial={emptyDraft()} categories={categories.data} submitLabel={words.add} busy={create.isPending} error={create.error}
          save={(input) => create.mutateAsync(input).then((p) => toast(t.staff.added(l(p.name))))}
          onSaved={() => void navigate('/staff/products')} />
      ) : categories.error ? <ErrorState error={categories.error} onRetry={() => void categories.refetch()} /> : <Skeleton height={480} />}
    </div>
  )
}
