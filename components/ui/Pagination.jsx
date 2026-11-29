'use client'

import { useMemo } from 'react'
import { FiChevronLeft, FiChevronRight, FiMoreHorizontal } from 'react-icons/fi'

/** Calcula os números visíveis e reticências da paginação. */
function usePaginationRange({ totalPages, currentPage, siblingCount = 1 }) {
  return useMemo(() => {
    // Define quantos botões cabem antes de precisar usar reticências.
    const totalPageNumbers = siblingCount * 2 + 5

    // Mostra todas as páginas quando a quantidade é pequena.
    if (totalPageNumbers >= totalPages) {
      return Array.from({ length: totalPages }, (_, idx) => idx + 1)
    }

    const leftSiblingIndex = Math.max(currentPage - siblingCount, 1)
    const rightSiblingIndex = Math.min(currentPage + siblingCount, totalPages)

    const shouldShowLeftDots = leftSiblingIndex > 2
    const shouldShowRightDots = rightSiblingIndex < totalPages - 2

    const firstPageIndex = 1
    const lastPageIndex = totalPages

    // Exibe o início da lista e reticências apenas à direita.
    if (!shouldShowLeftDots && shouldShowRightDots) {
      const leftItemCount = 3 + 2 * siblingCount
      const leftRange = Array.from({ length: leftItemCount }, (_, idx) => idx + 1)
      return [...leftRange, 'DOTS_RIGHT', lastPageIndex]
    }

    // Exibe o fim da lista e reticências apenas à esquerda.
    if (shouldShowLeftDots && !shouldShowRightDots) {
      const rightItemCount = 3 + 2 * siblingCount
      const rightRange = Array.from(
        { length: rightItemCount },
        (_, idx) => totalPages - rightItemCount + idx + 1
      )
      return [firstPageIndex, 'DOTS_LEFT', ...rightRange]
    }

    // Exibe o trecho central com reticências nos dois lados.
    if (shouldShowLeftDots && shouldShowRightDots) {
      const middleRange = Array.from(
        { length: rightSiblingIndex - leftSiblingIndex + 1 },
        (_, idx) => leftSiblingIndex + idx
      )
      return [firstPageIndex, 'DOTS_LEFT', ...middleRange, 'DOTS_RIGHT', lastPageIndex]
    }

    // Fallback defensivo para estados de paginação inconsistentes.
    return []
  }, [totalPages, currentPage, siblingCount])
}

/**
 * Componente Reutilizável de Paginação
 * 
 * @param {number} currentPage - Página atual (iniciando em 1)
 * @param {number} totalPages - Total de páginas
 * @param {function} onPageChange - Callback executado ao trocar de página (page => void)
 * @param {number} siblingCount - Quantidade de botões ao redor da página ativa (default: 1)
 * @param {string} className - Classes adicionais para o container
 */
export function Pagination({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  siblingCount = 1,
  className = '',
}) {
  const paginationRange = usePaginationRange({
    totalPages,
    currentPage,
    siblingCount,
  })

  // Controla o estado disabled dos botões laterais.
  const isFirstPage = currentPage === 1
  const isLastPage = currentPage === totalPages

  return (
    <div
      className={`flex items-center justify-end  px-3 py-2 bg-white/95 rounded-2xl border border-slate-200/80 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.45)] select-none ${className}`}
    >
      {/* Trilho com três regiões: anterior, páginas e próximo. */}
      <div className="flex items-center justify-center gap-2 sm:gap-8   ">
        {/* Navegação para a página anterior, isolada à esquerda. */}
        <button
          type="button"
          onClick={() => !isFirstPage && onPageChange(currentPage - 1)}
          disabled={isFirstPage}
          title="Página Anterior"
          aria-label="Página anterior"
          className={`flex items-center justify-center h-8 w-8 rounded-xl border transition-all duration-200 ${
            isFirstPage
              ? 'border-slate-200 text-slate-300 cursor-not-allowed'
              : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-950 active:scale-95 cursor-pointer'
          }`}
        >
          <FiChevronLeft className="w-4 h-4 shrink-0" />
        </button>
        {/* Região central exclusiva dos números das páginas. */}
        <div className="hidden min-[420px]:flex items-center gap-0.5 rounded-xl border border-slate-200 bg-slate-50/70 p-1">
          {paginationRange.map((pageNumber, idx) => {
            // Reticências ocupam um slot fixo para evitar deslocamento visual.
            if (pageNumber === 'DOTS_LEFT' || pageNumber === 'DOTS_RIGHT') {
              return (
                <div
                  key={`dots-${idx}`}
                  className="w-6 h-7 flex items-center justify-center text-slate-400 select-none"
                >
                  <FiMoreHorizontal className="w-4 h-4" />
                </div>
              )
            }

            const isActive = pageNumber === currentPage

            return (
              <button
                key={pageNumber}
                type="button"
                onClick={() => onPageChange(pageNumber)}
                className={`w-7 h-7 rounded-lg text-[11px] font-semibold transition-all duration-200 flex items-center justify-center cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-950 active:scale-95'
                }`}
              >
                {pageNumber}
              </button>
            )
          })}
        </div>

        {/* Indicador central compacto para telas estreitas. */}
        <div className="flex min-[420px]:hidden items-center rounded-xl border border-slate-200 bg-white px-3 h-9 text-[11px] font-semibold text-slate-600">
          {currentPage} / {totalPages}
        </div>

        {/* Navegação para a próxima página, isolada à direita. */}
        <button
          type="button"
          onClick={() => !isLastPage && onPageChange(currentPage + 1)}
          disabled={isLastPage}
          title="Próxima Página"
          aria-label="Próxima página"
          className={`flex items-center justify-center h-8 w-8 rounded-xl border transition-all duration-200 ${
            isLastPage
              ? 'border-slate-200 text-slate-300 cursor-not-allowed'
              : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-950 active:scale-95 cursor-pointer'
          }`}
        >
          <FiChevronRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </div>
  )
}
