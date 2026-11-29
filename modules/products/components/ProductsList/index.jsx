'use client'

import { DataTable } from '@/components/ui/DataTable'
import { getProductTableColumns } from '../../schemas/productTableSchema'

export function ProductsList({
  products,
  isLoading,
  onEdit,
  onArchive,
  onDelete,
  onStatusChange,
}) {
  const columns = getProductTableColumns({
    onEdit,
    onArchive,
    onDelete,
    onStatusChange,
  })

  return (
    <DataTable
      columns={columns}
      data={products}
      isLoading={isLoading}
      rowKey="id"
      striped={true}
      emptyMessage="Nenhum produto encontrado. Cadastre o primeiro item do catálogo."
      className="min-h-[360px]"
      headerClassName="border-b border-slate-200"
    />
  )
}
