'use client'

import { DataTable } from '@/components/ui/DataTable'
import { getCardapioTableColumns } from '../../schemas/productTableSchema'

export function ProductsList({
  items,
  isLoading,
  onEdit,
  onArchive,
  onDelete,
  onStatusChange,
}) {
  const columns = getCardapioTableColumns({
    onEdit,
    onArchive,
    onDelete,
    onStatusChange,
  })

  return (
    <DataTable
      columns={columns}
      data={items}
      isLoading={isLoading}
      rowKey="id"
      striped={true}
      emptyMessage="Nenhum item encontrado. Cadastre o primeiro item do cardápio."
      className="min-h-[360px]"
      headerClassName="border-b border-slate-200"
    />
  )
}
