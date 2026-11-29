import React from 'react'

export function Input({
  label,
  error,
  leftIcon: LeftIcon,       // Ícone opcional para a esquerda
  rightIcon: RightIcon,     // Ícone ou botão opcional para a direita
  onRightIconClick,         // Função caso o ícone da direita seja clicable
  className = '',
  inputClassName = '',
  labelClassName = '',
  iconColor = 'text-gray-400',
  ...props                  // Aqui entram magicamente o type, value, onChange, placeholder, required, etc.
}) {
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label className={`block text-sm font-medium mb-1 ${labelClassName}`}>
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        {/* Renderiza o ícone esquerdo se ele for passado */}
        {LeftIcon && (
          <span className={`absolute left-3.5 flex items-center pointer-events-none ${iconColor}`}>
            <LeftIcon className="w-5 h-5" />
          </span>
        )}

        <input
          {...props}
          className={`w-full py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 transition duration-200
            autofill:shadow-[inset_0_0_0px_1000px_white] autofill:[-webkit-text-fill-color:#111827]
            ${LeftIcon ? 'pl-11' : 'px-4'}
            ${RightIcon ? 'pr-11' : 'pr-4'}
            ${
              error
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:ring-blue-500 focus:border-transparent'
            }
            ${inputClassName}
          `}
        />

        {/* Renderiza o ícone/botão direito se ele for passado */}
        {RightIcon && (
          <button
            type="button"
            onClick={onRightIconClick}
            className="absolute right-3.5 text-gray-400 hover:text-gray-600 flex items-center focus:outline-none cursor-pointer"
          >
            <RightIcon className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Mensagem de Erro */}
      {error && (
        <span className="text-xs text-red-500 mt-1 block">
          {error}
        </span>
      )}
    </div>
  )
}
