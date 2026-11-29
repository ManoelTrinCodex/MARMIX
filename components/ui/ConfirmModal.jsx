'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { FiAlertTriangle, FiX, FiCheck, FiInfo, FiTrash2 } from 'react-icons/fi'

/**
 * Modal de Confirmação Reutilizável
 * 
 * @param {boolean} isOpen - Controla se o modal está visível
 * @param {function} onClose - Função para fechar o modal/cancelar
 * @param {function} onConfirm - Função executada ao confirmar a ação
 * @param {string} title - Título do modal
 * @param {string|React.ReactNode} description - Descrição ou mensagem detalhada
 * @param {string} confirmText - Rótulo do botão principal (default: "Confirmar")
 * @param {string} cancelText - Rótulo do botão de cancelamento (default: "Cancelar")
 * @param {'danger' | 'warning' | 'info' | 'success'} variant - Variante visual e de cor
 * @param {React.ElementType} icon - Ícone opcional do react-icons
 * @param {boolean} isLoading - Estado de carregamento do botão de confirmação
 */
export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirmar Ação',
  description = 'Tem certeza que deseja prosseguir com esta ação?',
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  variant = 'danger',
  icon: CustomIcon,
  isLoading = false,
}) {
  // Fecha o modal ao pressionar a tecla ESC
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !isLoading) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isLoading, onClose])

  if (!isOpen) return null

  // Configuração dos temas por variante
  const variantStyles = {
    danger: {
      bgIcon: 'bg-rose-100 text-rose-600 border-rose-200',
      confirmBtn: 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs',
      defaultIcon: FiTrash2,
    },
    warning: {
      bgIcon: 'bg-amber-100 text-amber-600 border-amber-200',
      confirmBtn: 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs',
      defaultIcon: FiAlertTriangle,
    },
    info: {
      bgIcon: 'bg-blue-100 text-blue-600 border-blue-200',
      confirmBtn: 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs',
      defaultIcon: FiInfo,
    },
    success: {
      bgIcon: 'bg-emerald-100 text-emerald-600 border-emerald-200',
      confirmBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs',
      defaultIcon: FiCheck,
    },
  }

  const currentVariant = variantStyles[variant] || variantStyles.danger
  const IconComponent = CustomIcon || currentVariant.defaultIcon

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      
      {/* CARD DO MODAL */}
      <div 
        className="w-full max-w-md bg-white rounded-3xl border border-gray-100 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* CABEÇALHO COM BOTÃO FECHAR */}
        <div className="flex items-center justify-between p-4 pb-0">
          <div className={`p-2.5 rounded-2xl border flex items-center justify-center ${currentVariant.bgIcon}`}>
            <IconComponent className="w-5 h-5" />
          </div>
          
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>

        {/* CONTEÚDO PRINCIPAL */}
        <div className="p-5 space-y-2">
          <h3 className="text-base font-extrabold text-slate-800 tracking-tight leading-snug">
            {title}
          </h3>
          <div className="text-xs text-slate-500 font-medium leading-relaxed">
            {description}
          </div>
        </div>

        {/* RODAPÉ DE AÇÕES */}
        <div className="p-4 bg-slate-50/70 border-t border-gray-100 flex items-center justify-end gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-xs font-bold text-gray-600 border-gray-200 hover:bg-gray-100 rounded-xl"
          >
            {cancelText}
          </Button>

          <Button
            type="button"
            onClick={onConfirm}
            isLoading={isLoading}
            disabled={isLoading}
            className={`px-5 py-2 text-xs font-bold rounded-xl cursor-pointer ${currentVariant.confirmBtn}`}
          >
            {confirmText}
          </Button>
        </div>

      </div>
    </div>
  )
}

