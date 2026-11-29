'use client'

import { useState } from 'react'
import { toast } from 'react-hot-toast'
import { FiAlertCircle, FiArchive, FiCheckCircle, FiPlus, FiShoppingBag, FiTrash2 } from 'react-icons/fi'
import { Button } from '@/components/ui/Button'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import { Pagination } from '@/components/ui/Pagination'
import { Paragraph } from '@/components/ui/Paragraph'
import { Title } from '@/components/ui/Title'
import { createProductCategory, getProductDetails, archiveProduct, createProduct, updateProduct, deleteProduct } from '../../services/productApiService'
import { useProducts } from '../../hooks/useProducts'
import { ProductFilters } from '../ProductFilters'
import { ProductForm } from '../ProductForm'
import { ProductsList } from '../ProductsList'
import { SummaryCard } from '../SummaryCard'

export function ProductsPage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [categoryId, setCategoryId] = useState('all')
  const [page, setPage] = useState(1)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [isLoadingProduct, setIsLoadingProduct] = useState(false)
  const [archiveTarget, setArchiveTarget] = useState(null)
  const [isArchiving, setIsArchiving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState('')
  const filters = {
    search,
    status,
    categoryId: categoryId === 'all' ? '' : categoryId,
    page,
    pageSize: 10,
  }
  const {
    products,
    categories,
    pagination,
    summary,
    adminId,
    isLoading,
    error,
    reload,
  } = useProducts(filters)

  const openNewProduct = () => {
    setEditingProduct(null)
    setActionError('')
    setIsFormOpen(true)
  }

  const openProduct = async (row) => {
    setIsLoadingProduct(true)
    setActionError('')
    try {
      const result = await getProductDetails(row.id)
      setEditingProduct(result)
      setIsFormOpen(true)
    } catch (requestError) {
      toast.error(requestError.message)
    } finally {
      setIsLoadingProduct(false)
    }
  }

  const handleSaveProduct = async (productId, payload) => {
    const result = productId
      ? await updateProduct(productId, payload)
      : await createProduct(payload)

    setIsFormOpen(false)
    setEditingProduct(null)
    setActionError('')
    reload()

    for (const warning of result.warnings || []) toast.error(warning)
    toast.success(productId ? 'Produto atualizado.' : 'Produto cadastrado.')
    return result.product
  }

  const handleCreateCategory = async (name) => {
    const result = await createProductCategory({ name, description: null })
    reload()
    return result.category
  }

  const handleArchive = async () => {
    if (!archiveTarget) return
    setIsArchiving(true)
    setActionError('')
    try {
      await archiveProduct(archiveTarget.id)
      setArchiveTarget(null)
      reload()
      toast.success('Produto arquivado. Ele foi mantido no histórico do catálogo.')
    } catch (requestError) {
      setActionError(requestError.message)
      toast.error(requestError.message)
    } finally {
      setIsArchiving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    setActionError('')
    try {
      await deleteProduct(deleteTarget.id)
      setDeleteTarget(null)
      reload()
      toast.success('Produto excluído permanentemente.')
    } catch (requestError) {
      setActionError(requestError.message)
      toast.error(requestError.message)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleStatusChange = async (productId, newStatus) => {
    setActionError('')
    try {
      await updateProduct(productId, { status: newStatus })
      reload()
      toast.success(newStatus === 'available' ? 'Produto disponibilizado.' : 'Produto marcado como indisponível.')
    } catch (requestError) {
      setActionError(requestError.message)
      toast.error(requestError.message)
    }
  }

  const updateFilter = (callback, value) => {
    callback(value)
    setPage(1)
  }

  console.log(summary)

  return (
    <div className="flex min-h-full flex-col gap-4 px-3 py-4 sm:gap-5 sm:px-0 sm:py-0">
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="mb-2 flex items-center gap-2 text-blue-700">
            <FiShoppingBag className="h-4 w-4" />
            <span className="text-[10px] font-bold uppercase tracking-[0.18em]">
              Gestão do catálogo
            </span>
          </div>
          <Title
            H={1}
            text="Produtos"
            className="text-2xl font-bold tracking-tight text-slate-900"
          />
          <Paragraph
            text="Organize seus itens, preços, estoque e informações que ajudam a IA a atender seus clientes."
            className="mt-1 max-w-2xl text-sm text-slate-500"
          />
        </div>
        <Button
          type="button"
          leftIcon={FiPlus}
          onClick={openNewProduct}
          disabled={!adminId || isLoadingProduct}
          className="w-full sm:w-auto"
        >
          Novo produto
        </Button>
      </header>

      <section className=" flex  gap-3   justify-center  w-full   bg-white rounded-2xl border border-slate-200 p-3 sm:p-4">
        <SummaryCard
          label="Produtos cadastrados"
          value={summary.total}
          icon={FiShoppingBag}
                variant="primary"
        />
        <SummaryCard
          label="Disponíveis"
          value={summary.available}
          icon={FiCheckCircle}
                variant="success"
        />
        <SummaryCard
          label="Sem estoque"
          value={summary.outOfStock}
          icon={FiAlertCircle}
                variant="warning"
        />
      </section>

      <ProductFilters
        search={search}
        status={status}
        categoryId={categoryId}
        categories={categories}
        onSearchChange={(value) => updateFilter(setSearch, value)}
        onStatusChange={(value) => updateFilter(setStatus, value)}
        onCategoryChange={(value) => updateFilter(setCategoryId, value)}
      />

      {(error || actionError) && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error || actionError}
        </div>
      )}

      <ProductsList
        products={products}
        isLoading={isLoading || isLoadingProduct}
        onEdit={openProduct}
        onArchive={setArchiveTarget}
        onDelete={setDeleteTarget}
        onStatusChange={handleStatusChange}
      />

      <div className="flex flex-col gap-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <span>
          {pagination.total === 0
            ? 'Nenhum produto cadastrado'
            : `Exibindo ${products.length} de ${pagination.total} produtos`}
        </span>
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      </div>

      {isFormOpen && adminId && (
        <ProductForm
          key={editingProduct?.product?.id || 'new-product'}
          product={editingProduct?.product || null}
          productPrompt={editingProduct?.productPrompt || ''}
          categories={categories}
          adminId={adminId}
          onClose={() => {
            setIsFormOpen(false)
            setEditingProduct(null)
          }}
          onSave={handleSaveProduct}
          onCreateCategory={handleCreateCategory}
          onPartialSave={reload}
                onCategoriesChange={reload}
        />
      )}

      <ConfirmModal
        isOpen={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        title="Arquivar produto"
        description={
          archiveTarget
            ? `“${archiveTarget.name}” deixará de aparecer como item ativo. O registro será preservado para não quebrar pedidos existentes.`
            : ''
        }
        confirmText="Arquivar"
        variant="warning"
        icon={FiArchive}
        isLoading={isArchiving}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir produto"
        description={
          deleteTarget
            ? `“${deleteTarget.name}” será removido permanentemente. Esta ação não pode ser desfeita.`
            : ''
        }
        confirmText="Excluir"
        variant="danger"
        icon={FiTrash2}
        isLoading={isDeleting}
      />
    </div>
  )
}
