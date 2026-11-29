'use client'

import { SearchInput } from '@/components/ui/SearchInput'
import { Select } from '@/components/ui/Select'

const statusOptions = [
  { value: 'all', label: 'Todos os status' },
  { value: 'available', label: 'Disponível' },
  { value: 'unavailable', label: 'Indisponível' },
  { value: 'archived', label: 'Arquivado' },
]

export function ProductFilters({
  search,
  status,
  categoryId,
  categories,
  onSearchChange,
  onStatusChange,
  onCategoryChange,
}) {
  return (
    <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:grid-cols-[minmax(220px,1fr)_190px_210px] sm:p-4">
      <SearchInput
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        onClear={() => onSearchChange('')}
        placeholder="Buscar produto pelo nome..."
      />
      <Select
        name="status"
        value={status}
        onChange={(event) => onStatusChange(event.target.value)}
        options={statusOptions}
        placeholder=""
        className="min-w-0"
      />
      <Select
        name="category"
        value={categoryId}
        onChange={(event) => onCategoryChange(event.target.value)}
        options={[
          { value: 'all', label: 'Todas as categorias' },
          ...categories.map((category) => ({
            value: category.id,
            label: category.name,
          })),
        ]}
        placeholder=""
        className="min-w-0"
      />
    </div>
  )
}
