'use client'

import { useState } from 'react'
import { toast } from 'react-hot-toast'
import { FiAlertCircle, FiCheckCircle, FiCoffee, FiPlus, FiTrash2 } from 'react-icons/fi'
import { Button } from '@/components/ui/Button'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import { Pagination } from '@/components/ui/Pagination'
import { Paragraph } from '@/components/ui/Paragraph'
import { Title } from '@/components/ui/Title'
import { createProductCategory, getCardapioItemDetails, createCardapioItem, updateCardapioItem, deleteCardapioItem } from '../../services/productApiService'
import { useCardapio } from '../hooks/useProducts'
import { ProductFilters } from '../Filters'
import { ProductForm } from '../Form'
import { ProductsList } from '../List'
import { SummaryCard } from '../SummaryCard'

export function CardapioPage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [categoryId, setCategoryId] = useState('all')
  const [page, setPage] = useState(1)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [isLoadingItem, setIsLoadingItem] = useState(false)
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
    items,
    categories,
    pagination,
    summary,
    adminId,
    isLoading,
    error,
    reload,
  } = useCardapio(filters)

  const openNewItem = () => {
    setEditingItem(null)
    setActionError('')
    setIsFormOpen(true)
  }

  const openItem = async (row) => {
    setIsLoadingItem(true)
    setActionError('')
    try {
      const result = await getCardapioItemDetails(row.id)
      setEditingItem(result)
      setIsFormOpen(true)
    } catch (requestError) {
      toast.error(requestError.message)
    } finally {
      setIsLoadingItem(false)
    }
  }

  const handleSaveItem = async (itemId, payload) => {
    const result = itemId
      ? await updateCardapioItem(itemId, payload)
      : await createCardapioItem(payload)

    setIsFormOpen(false)
    setEditingItem(null)
    setActionError('')
    reload()

    for (const warning of result.warnings || []) toast.error(warning)
    toast.success(itemId ? 'Item atualizado.' : 'Item cadastrado.')
    return result.item
  }

  const handleCreateCategory = async (name) => {
    const result = await createProductCategory({ name, description: null })
    reload()
    return result.category
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    setActionError('')
    try {
      await deleteCardapioItem(deleteTarget.id)
      setDeleteTarget(null)
      reload()
      toast.success('Item excluído permanentemente.')
    } catch (requestError) {
      setActionError(requestError.message)
      toast.error(requestError.message)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleStatusChange = async (itemId, newStatus) => {
    setActionError('')
    try {
      await updateCardapioItem(itemId, { status: newStatus })
      reload()
      toast.success(newStatus === 'available' ? 'Item disponibilizado.' : 'Item marcado como indisponível.')
    } catch (requestError) {
      setActionError(requestError.message)
      toast.error(requestError.message)
    }
  }

  const updateFilter = (callback, value) => {
    callback(value)
    setPage(1)
  }

  return (
    <div className="flex min-h-full flex-col gap-4 px-3 py-4 sm:gap-5 sm:px-0 sm:py-0">
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="mb-2 flex items-center gap-2 text-blue-700">
                      <FiCoffee className="h-4 w-4" />
            <span className="text-[10px] font-bold uppercase tracking-[0.18em]">
              Gestão do cardápio
            </span>
          </div>
          <Title
            H={1}
            text="Cardápio"
            className="text-2xl font-bold tracking-tight text-slate-900"
          />
          <Paragraph
            text="Cadastre os itens do seu marmitex: arroz, feijão, macarrão, carnes, saladas e acompanhamentos."
            className="mt-1 max-w-2xl text-sm text-slate-500"
          />
        </div>
        <Button
          type="button"
          leftIcon={FiPlus}
          onClick={openNewItem}
          disabled={!adminId || isLoadingItem}
          className="w-full sm:w-auto"
        >
          Novo item
        </Button>
      </header>

      <section className=" flex  gap-3   justify-center  w-full   bg-white rounded-2xl border border-slate-200 p-3 sm:p-4">
        <SummaryCard
          label="Itens cadastrados"
          value={summary.total}
                  icon={FiCoffee}
                variant="primary"
        />
        <SummaryCard
          label="Disponíveis"
          value={summary.available}
          icon={FiCheckCircle}
                variant="success"
        />
        <SummaryCard
          label="Indisponíveis"
          value={summary.unavailable}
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
              items={items}
        isLoading={isLoading || isLoadingItem}
        onEdit={openItem}
        onDelete={setDeleteTarget}
        onStatusChange={handleStatusChange}
      />

      <div className="flex flex-col gap-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <span>
          {pagination.total === 0
            ? 'Nenhum item cadastrado'
            : `Exibindo ${items.length} de ${pagination.total} itens`}
        </span>
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      </div>

      {isFormOpen && adminId && (
        <ProductForm
          key={editingItem?.item?.id || 'new-item'}
          product={editingItem?.item || null}
          productPrompt={editingItem?.productPrompt || ''}
          categories={categories}
          adminId={adminId}
          onClose={() => {
            setIsFormOpen(false)
            setEditingItem(null)
          }}
          onSave={handleSaveItem}
          onCreateCategory={handleCreateCategory}
          onPartialSave={reload}
                onCategoriesChange={reload}
        />
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir item"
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
