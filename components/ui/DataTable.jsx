'use client'

import { FiInbox } from 'react-icons/fi'

/**
 * DataTable Flexbox Reutilizável com Scrollbar Customizada
 */
export function DataTable({
  columns = [],
  data = [],
  rowKey = 'id',
  striped = true,
  emptyMessage = 'Nenhum registro encontrado.',
  isLoading = false,
  className = '',
  headerClassName = '',
}) {
  const safeColumns = Array.isArray(columns) ? columns : []
  const safeData = Array.isArray(data) ? data : []

  const getColumnStyle = (col) => {
    if (col.width) {
      return {
        width: col.width,
        minWidth: col.width,
        maxWidth: col.width,
        flexShrink: 0,
        flexGrow: 0,
      }
    }
    return {
      flex: '1 1 0%',
      minWidth: '120px',
    }
  }

  return (
    <div className={`p-4 bg-white rounded-2xl border border-gray-200/80 shadow-2xs overflow-hidden flex flex-col min-h-0 ${className}`}>
      {/* Scroll horizontal automático com estilização fina de scrollbar */}
      <div className="flex-1 min-h-0 overflow-auto [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-200 hover:[&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full">
        <div className="min-w-max min-h-full flex flex-col">
          
          {/* HEADER DA TABELA */}
          <div className={`flex items-center justify-between   bg-gray-50/90 border-b border-gray-200/80 py-3.5 px-0 text-[0.8rem] font-extrabold text-gray-400 uppercase tracking-wider select-none ${headerClassName}`}>
            {safeColumns.map((col, idx) => {
              const Icon = col.icon
              const alignClass =
                col.align === 'center'
                  ? 'justify-center text-center'
                  : col.align === 'right'
                  ? 'justify-end text-right'
                  : 'justify-start text-left'

              return (
                <div
                  key={col.key || idx}
                  style={getColumnStyle(col)}
                  className={`flex items-center gap-2 px-0 box-border ${alignClass} ${col.headerClassName || col.className || ''}`}
                >
                  {Icon && <Icon className="w-5 h-5 text-gray-400 shrink-0" />}
                  <span className="truncate">{col.label}</span>
                </div>
              )
            })}
          </div>

          {/* CORPO DA TABELA (LINHAS) */}
          {isLoading && safeData.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-[0.8rem] font-semibold text-gray-400 gap-2">
              <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span>Carregando informações...</span>
            </div>
          ) : safeData.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center  font-semibold text-gray-400 gap-2">
              <FiInbox className="w-8 h-8 text-gray-300" />
              <span>{emptyMessage}</span>
            </div>
          ) : (
            safeData.map((row, rowIndex) => {
              const isEven = rowIndex % 2 === 0
              const rowBg = striped && !isEven ? 'bg-gray-50/40' : 'bg-white'

              return (
                <div
                  key={row[rowKey] || rowIndex}
                  className={`border flex items-center justify-between py-3 px-0 border-b border-gray-100/80 transition-colors hover:bg-slate-50/80 ${rowBg}`}
                >
                  {safeColumns.map((col, colIndex) => {
                    const alignClass =
                      col.align === 'center'
                        ? 'justify-center text-center'
                        : col.align === 'right'
                        ? 'justify-end text-right'
                        : 'justify-start text-left'

                    const rawValue = row[col.key]

                    return (
                      <div
                        key={col.key || colIndex}
                        style={getColumnStyle(col)}
                        className={`flex items-center px-0 text-xs text-gray-700 font-medium box-border ${alignClass} ${col.cellClassName || col.className || ''}`}
                      >
                        {col.render
                          ? col.render(rawValue, row, rowIndex)
                          : rawValue ?? '--'}
                      </div>
                    )
                  })}
                </div>
              )
            })
          )}

        </div>
      </div>
    </div>
  )
}

