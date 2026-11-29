'use client'

import Link from 'next/link'
import { BrandIcon } from '@/components/ui/BrandIcon'

export function Logo({ 
  href = '/dashboard', 
  size = 'md', 
  fontSize, 
  iconSize, // Permite controlar o tamanho do ícone de forma independente se necessário
  textColor, 
  showIcon = true, 
  className = '' 
}) {
  const sizes = {
    sm: {
      iconSize: 'w-7 h-7',
      fontSize: '1.125rem',
    },
    md: {
      iconSize: 'w-9 h-9',
      fontSize: '1.25rem',
    },
    lg: {
      iconSize: 'w-11 h-11',
      fontSize: '1.5rem',
    }
  }

  const currentSize = sizes[size] || sizes.md
  const finalFontSize = fontSize || currentSize.fontSize
  const finalIconSize = iconSize || currentSize.iconSize

  const letters = [
      { char: 'M', color: '#0052cc' },
      { char: 'A', color: '#10b981' },
      { char: 'R', color: '#f59e0b' },
      { char: 'M', color: '#8b5cf6' },
      { char: 'I', color: '#f43f5e' },
      { char: 'X', color: '#ec4899' },
    ]

  const content = (
    <div className={`flex items-center gap-2.5 cursor-pointer select-none group ${className}`}>
      
      {/* Importa e exibe o BrandIcon isolado */}
      {showIcon && (
        <div className={`relative flex items-center justify-center ${finalIconSize} transition-transform duration-300 group-hover:scale-105 flex-shrink-0`}>
          <BrandIcon className="w-full h-full filter drop-shadow-sm" />
        </div>
      )}

      {/* Texto MARMIX */}
      <div className="flex items-center tracking-tight">
        {letters.map((item, index) => (
          <span
            key={index}
            className="font-black px-[0.5px] transition-colors duration-200"
            style={{ 
              color: textColor || item.color,
              fontSize: finalFontSize 
            }}
          >
            {item.char}
          </span>
        ))}
      </div>
    </div>
  )

  if (href) {
    return <Link href={href}>{content}</Link>
  }

  return content
}
