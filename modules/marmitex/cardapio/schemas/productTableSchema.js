'use client'

import { ToggleSwitch } from '@/components/ui/ToggleSwitch'
import { 
  FiPackage, 
  FiTag, 
  FiToggleRight, 
  FiEdit3, 
  FiTrash2,
  FiShoppingCart,
  FiSettings,
  FiLayers,
  FiFileText,
} from 'react-icons/fi'

/**
 * Retorna o schema de colunas injetando os callbacks de ação
 */
export const getCardapioTableColumns = ({ onEdit, onDelete, onStatusChange }) => [
  {
    key: 'image_url',
    label: '',
    icon: FiShoppingCart,
    width: '60px',
    align: 'center',
    headerClassName: '', 
    className: '',
    render: (_, row) => (
      <div className="flex items-center justify-center w-full">
        {row.image_url ? (
          <img 
            src={row.image_url} 
            alt={row.name || 'Imagem do item'} 
            className="w-8 h-8 rounded-xl object-cover border border-slate-200/80 flex-shrink-0 shadow-2xs hover:scale-105 transition-transform duration-200" 
          />
        ) : (
          <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs flex-shrink-0 border border-slate-200/60 shadow-2xs">
            <FiPackage className="h-4 w-4" />
          </div>
        )}
      </div>
    ),
  },
  {
    key: 'name',
    label: 'Item do Cardápio',
    icon: FiPackage,
    width: '250px',
    headerClassName: '', 
    className: '',
    render: (value, row) => (
      <div className="min-w-0 w-full">
        <span className="font-semibold text-slate-900 block truncate">{value}</span>
      </div>
    ),
  },
  {
    key: 'category_name',
    label: 'Categoria',
    icon: FiTag,
    width: '180px',
    align: 'center',
    headerClassName: '', 
    className: '',
    render: (value) => (
      <div className="min-w-0 w-full">
        <span className="block font-medium text-slate-800 truncate">{value || 'Sem categoria'}</span>
      </div>
    ),
  },
  {
    key: 'description',
    label: 'Descrição',
    icon: FiLayers,
    width: '250px',
    headerClassName: '', 
    className: '',
    render: (value) => (
      <div className="min-w-0 w-full">
        <span className="block text-slate-600 truncate max-w-xs">{value || '—'}</span>
      </div>
    ),
  },
  {
      key: 'product_prompt',
      label: 'Instruções IA',
      icon: FiFileText,
      width: '250px',
      headerClassName: '', 
      className: '',
      render: (value) => (
        <div className="min-w-0 w-full">
          <span className="block text-slate-500 truncate max-w-xs font-mono text-xs">{value || '—'}</span>
        </div>
      ),
    },
    {
    key: 'display_order',
    label: 'Ordem',
    icon: FiSettings,
    width: '80px',
    align: 'center',
    headerClassName: '', 
    className: '',
    render: (value) => (
      <div className="flex items-center justify-center w-full">
        <span className="text-sm font-mono text-slate-700">{value ?? 0}</span>
      </div>
    ),
  },
  {
    key: 'z_index',
    label: 'Z-Index',
    icon: FiSettings,
    width: '80px',
    align: 'center',
    headerClassName: '', 
    className: '',
    render: (value) => (
      <div className="flex items-center justify-center w-full">
        <span className="text-sm font-mono text-slate-700">{value ?? 0}</span>
      </div>
    ),
  },
  {
    key: 'status',
    label: 'Status',
    icon: FiToggleRight,
    width: '150px',
    align: 'center',
    headerClassName: '', 
    className: '',
    render: (value, row) => (
      <div className="flex items-center justify-center w-full">
        {row.status === 'archived' ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
            Arquivado
          </span>
        ) : (
          <ToggleSwitch
            checked={value === 'available'}
            onChange={(checked) => onStatusChange(row.id, checked ? 'available' : 'unavailable')}
            size="md"
            disabled={row.status === 'archived'}
          />
        )}
      </div>
    ),
  },
  {
    key: 'actions',
    label: 'Ações',
    width: '120px',
    align: 'center',
    headerClassName: '', 
    className: '',
    render: (_, row) => (
      <div className="flex items-center justify-center gap-1.5 w-full">
        {/* Botão Editar */}
        <button
          onClick={() => onEdit(row)}
          title="Editar item"
          className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-50/80 hover:bg-slate-100 border border-slate-200/80 hover:border-slate-300 rounded-lg shadow-2xs hover:shadow-xs active:scale-95 transition-all duration-200 cursor-pointer"
        >
          <FiEdit3 className="w-4 h-4" />
        </button>

        {/* Botão Excluir */}
        <button
          onClick={() => onDelete(row)}
          title="Excluir item"
            className="p-1.5 text-rose-600 hover:text-rose-800 bg-rose-50/80 hover:bg-rose-100 border border-rose-200/80 hover:border-rose-300 rounded-lg shadow-2xs hover:shadow-xs active:scale-95 transition-all duration-200 cursor-pointer"
        >
          <FiTrash2 className="w-4 h-4" />
        </button>
      </div>
    ),
  },
]