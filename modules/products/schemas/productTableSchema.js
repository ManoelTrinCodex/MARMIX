'use client'

import { ToggleSwitch } from '@/components/ui/ToggleSwitch'
import { 
  FiPackage, 
  FiTag, 
  FiDollarSign,  
  FiToggleRight, 
  FiEdit3, 
  FiArchive, 
  FiTrash2,
  FiShoppingCart,
} from 'react-icons/fi'

/**
 * Retorna o schema de colunas injetando os callbacks de ação
 */
export const getProductTableColumns = ({ onEdit, onArchive, onDelete, onStatusChange }) => [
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
            alt={row.name || 'Imagem do produto'} 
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
    label: 'Produto',
    icon: FiPackage,
    width: '200px',
    headerClassName: '', 
    className: '',
    render: (value, row) => (
      <div className="min-w-0 w-full">
        <span className="font-semibold text-slate-900 block truncate">{value}</span>
        <span className="text-xs text-slate-500 block leading-tight truncate">
          {row.sku || 'Sem SKU'}
        </span>
      </div>
    ),
  },
  {
    key: 'category_name',
    label: 'Categoria',
    icon: FiTag,
    width: '200px',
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
    key: 'price',
    label: 'Preço',
    icon: FiDollarSign,
    width: '150px',
    align: 'center',
    headerClassName: '', 
    className: '',
    render: (value) => (
      <div className="flex items-center justify-center w-full">
        <span className="font-mono font-semibold text-slate-900">
          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0))}
        </span>
      </div>
    ),
  },
  {
    key: 'stock_quantity',
    label: 'Estoque',
    icon: FiPackage,
    width: '150px',
    align: 'center',
    headerClassName: '', 
    className: '',
    render: (_, row) => (
      <div className="flex items-center justify-center w-full">
        {row.track_stock ? (
          <span className="font-mono font-medium text-slate-900">
            {Number(row.stock_quantity || 0).toLocaleString('pt-BR')} {row.unit_of_measure || 'un'}
          </span>
        ) : (
          <span className="text-slate-500 text-sm font-medium">Sem controle</span>
        )}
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
            <FiArchive className="h-3.5 w-3.5" />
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
    width: '150px',
    align: 'center',
    headerClassName: '', 
    className: '',
    render: (_, row) => (
      <div className="flex items-center justify-center gap-1.5 w-full">
        {/* Botão Editar */}
        <button
          onClick={() => onEdit(row)}
          title="Editar produto"
          className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-50/80 hover:bg-slate-100 border border-slate-200/80 hover:border-slate-300 rounded-lg shadow-2xs hover:shadow-xs active:scale-95 transition-all duration-200 cursor-pointer"
        >
          <FiEdit3 className="w-4 h-4" />
        </button>

        {/* Botão Arquivar */}
        {row.status !== 'archived' && (
          <button
            onClick={() => onArchive(row)}
            title="Arquivar produto"
              className="p-1.5 text-amber-700 hover:text-amber-900 bg-amber-50/80 hover:bg-amber-100 border border-amber-200/80 hover:border-amber-300 rounded-lg shadow-2xs hover:shadow-xs active:scale-95 transition-all duration-200 cursor-pointer"
          >
            <FiArchive className="w-4 h-4" />
          </button>
        )}

        {/* Botão Excluir */}
        <button
          onClick={() => onDelete(row)}
          title="Excluir produto"
            className="p-1.5 text-rose-600 hover:text-rose-800 bg-rose-50/80 hover:bg-rose-100 border border-rose-200/80 hover:border-rose-300 rounded-lg shadow-2xs hover:shadow-xs active:scale-95 transition-all duration-200 cursor-pointer"
        >
          <FiTrash2 className="w-4 h-4" />
        </button>
      </div>
    ),
  },
]