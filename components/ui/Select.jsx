'use client'

import { useState, useRef, useEffect } from 'react'
import { FiChevronDown, FiCheck } from 'react-icons/fi'

export function Select({
  label,
  name,
  value,
  onChange,
  options = [],
  placeholder = 'Selecione...',
  leftIcon: Icon,
  className = '',
  labelClassName = '',
  iconColor = 'text-gray-400',
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  // Normaliza as opções no formato { value, label }
  const normalizedOptions = options.map((opt) => {
    const isObj = typeof opt === 'object' && opt !== null
    return {
      value: isObj ? opt.value : opt,
      label: isObj ? opt.label : opt,
    }
  })

  // Localiza a opção atualmente selecionada
  const selectedOption = normalizedOptions.find(
    (opt) => String(opt.value) === String(value)
  )

  // Fecha o dropdown ao clicar fora dele
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Simula o evento sintético do HTML para compatibilidade total no onChange
  const handleSelect = (optValue) => {
    if (disabled) return
    setIsOpen(false)
    if (onChange) {
      onChange({
        target: {
          name,
          value: optValue,
        },
      })
    }
  }

  return (
    <div ref={containerRef} className={`  flex flex-col gap-1 relative select-none ${className}`}>
      {label && (
              <label className={`text-[0.8rem] font-bold uppercase tracking-wider ${labelClassName}`}>
          {label}
        </label>
      )}

      {/* BOTÃO TRIGGER DO SELECT */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`  w-full min-w-max flex items-center justify-between gap-3 text-xs font-bold bg-gray-50/80 border border-gray-200/80 rounded-xl py-3 px-3.5 text-left transition-all duration-200 cursor-pointer hover:bg-white hover:border-gray-300 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 ${
          isOpen ? 'border-blue-500 bg-white ring-2 ring-blue-500/10 shadow-xs' : ''
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <div className="flex items-center gap-2 min-w-0">
                  {Icon && <Icon className={`w-4 h-4 flex-shrink-0 ${iconColor}`} />}
          <span className={`whitespace-nowrap ${selectedOption ? 'text-gray-800 font-extrabold' : 'text-gray-400 font-medium'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>

        <FiChevronDown
          className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-blue-600' : ''
          }`}
        />
      </button>

      {/* MENU DROPDOWN - MÁXIMO DE 6 ELEMENTOS (max-h-[204px]) */}
      {isOpen && !disabled && (
        <div className="absolute left-0 top-full mt-1.5 min-w-full w-max max-w-xs bg-white border border-gray-100/90 rounded-xl shadow-xl z-100 py-1.5 max-h-[210px] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#e2e8f0_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-300 animate-in fade-in zoom-in-95 duration-150">
          
          {/* Opção Padrão / Placeholder */}
          {placeholder && (
            <button
              type="button"
              onClick={() => handleSelect('')}
              className={`w-full text-left px-3.5 py-2 text-xs font-bold transition-colors flex items-center justify-between gap-3 cursor-pointer whitespace-nowrap ${
                !value
                  ? 'bg-blue-50/80 text-blue-600 font-black'
                  : 'text-gray-500 hover:bg-slate-50 hover:text-gray-900'
              }`}
            >
              <span>{placeholder}</span>
              {!value && <FiCheck className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />}
            </button>
          )}

          {/* Lista de Opções */}
          {normalizedOptions.map((opt) => {
            const isSelected = String(opt.value) === String(value)

            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleSelect(opt.value)}
                className={`w-full text-left px-3.5 py-2 text-xs font-bold transition-colors flex items-center justify-between gap-3 cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-blue-50/80 text-blue-600 font-black'
                    : 'text-gray-700 hover:bg-slate-50 hover:text-gray-900'
                }`}
              >
                <span>{opt.label}</span>
                {isSelected && <FiCheck className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

 