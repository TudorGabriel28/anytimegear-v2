import { useNavigate } from 'react-router'
import { useCategories, useCreateProduct } from '../../api/queries.ts'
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

  return (
    <div className="wrap page">
      <PageTitle title="New product" />
      <StaffNav />
      {categories.data ? (
        <ProductForm initial={emptyDraft()} categories={categories.data} submitLabel="Add product" busy={create.isPending} error={create.error}
          save={(input) => create.mutateAsync(input).then((p) => toast(`${p.name} added.`))}
          onSaved={() => void navigate('/staff/products')} />
      ) : categories.error ? <ErrorState error={categories.error} onRetry={() => void categories.refetch()} /> : <Skeleton height={480} />}
    </div>
  )
}
