 

import React from 'react'

export function Button({
  children,
  isLoading = false,
  pulseOnLoading = false, // <-- Novo prop opcional para ações como biometria
  variant = 'primary', // 'primary', 'gradient', 'accent', 'danger', 'secondary', 'outline'
  leftIcon: LeftIcon,      // Ícone opcional à esquerda
  rightIcon: RightIcon,    // Ícone opcional à direita
  className = '',
  disabled,
  ...props
}) {
  // Adicionado px-4 py-2.5 para dar volume ao botão
  const baseStyles = 'w-full rounded-lg py-3 font-medium text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2.5'
  
  const variants = {
    // Novo gradiente moderno unindo o Azul TRX (#4a77a8) com o Laranja TRX (#e87731)
    gradient: 'bg-gradient-to-r from-[#0052cc] via-[#4338ca] to-[#8b5cf6] hover:opacity-95 text-white shadow-md hover:shadow-lg',
    // Azul inspirado no "T" da logo TRX
    primary: 'bg-[#4a77a8] hover:bg-[#3b6088] text-white shadow-sm hover:shadow',
    // Laranja inspirado no "R" da logo TRX
    accent: 'bg-[#e87731] hover:bg-[#cc6627] text-white shadow-sm hover:shadow',
    // Vermelho inspirado no "X" da logo TRX
    danger: 'bg-[#c43a41] hover:bg-[#a62f36] text-white shadow-sm hover:shadow',
    // Neutros mantidos para opções secundárias
    secondary: 'bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300',
    outline: 'border-2 border-gray-200  hover:bg-gray-50 text-gray-700'
  }

  return (
    <button
      disabled={disabled || isLoading}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {/* Se estiver carregando e pulseOnLoading for true, mantém o ícone pulsando em vez do spinner */}
      {isLoading && pulseOnLoading ? (
        LeftIcon && <LeftIcon className="w-6 h-6 animate-pulse scale-110" />
      ) : isLoading ? (
        <span className="animate-spin w-5 h-5 border-2 border-current border-t-transparent rounded-full" />
      ) : (
        LeftIcon && <LeftIcon className="w-5 h-5" />
      )}

      {/* Renderiza o texto apenas se houver children */}
      {children && <span>{children}</span>}

      {/* Ícone direito */}
      {!isLoading && RightIcon && <RightIcon className="w-5 h-5" />}
    </button>
  )
}

