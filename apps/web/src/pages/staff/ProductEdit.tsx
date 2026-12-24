import { useNavigate, useParams } from 'react-router'
import { useCategories, useProducts, useUpdateProduct } from '../../api/queries.ts'
import { LinkButton } from '../../ui/Button.tsx'
import { PageTitle } from '../../ui/PageTitle.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../ui/States.tsx'
import { useToast } from '../../ui/Toast.tsx'
import { draftOf } from './productDraft.ts'
import { ProductForm } from './ProductForm.tsx'
import { StaffNav } from './StaffNav.tsx'

export default function ProductEdit() {
  const { id = '' } = useParams()
  const products = useProducts()
  const categories = useCategories()
  const update = useUpdateProduct()
  const navigate = useNavigate()
  const toast = useToast()
  const product = products.data?.items.find((p) => p.id === id)
  const failed = products.error ?? categories.error

  return (
    <div className="wrap page">
      <PageTitle title={product ? `Edit ${product.name}` : 'Edit product'} />
      <StaffNav />
      {product && categories.data ? (
        <ProductForm key={product.id} initial={draftOf(product)} categories={categories.data} submitLabel="Save changes"
          busy={update.isPending} error={update.error}
          save={(input) => update.mutateAsync({ id: product.id, input }).then((p) => toast(`${p.name} saved.`))}
          onSaved={() => void navigate('/staff/products')} />
      ) : failed ? (
        <ErrorState error={failed} onRetry={() => { void products.refetch(); void categories.refetch() }} />
      ) : products.data && !product && !products.isFetching ? (
        <EmptyState title="That product is not here" action={<LinkButton to="/staff/products">All products</LinkButton>}>It may have been deleted.</EmptyState>
      ) : <Skeleton height={480} />}
    </div>
  )
}
