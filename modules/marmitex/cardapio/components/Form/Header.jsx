'use client'

import { FiX } from 'react-icons/fi'
import { Button } from '@/components/ui/Button'

export function ProductFormHeader({ productId, isSaving, isUploadingImage, isClosing, onClose }) {
  return (
    <header className="flex items-start justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-600">
          Catálogo
        </p>
        <h2 id="product-form-title" className="mt-1 text-xl font-bold text-slate-900">
          {productId ? 'Editar produto' : 'Novo produto'}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Cadastre informações, preço, disponibilidade e contexto para o atendimento.
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        disabled={isSaving || isUploadingImage || isClosing}
        aria-label="Fechar formulário"
        className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
      >
        <FiX className="h-5 w-5" />
      </button>
    </header>
  )
}