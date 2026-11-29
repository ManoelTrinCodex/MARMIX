'use client'

import { FiSearch, FiX } from 'react-icons/fi'

export function SearchInput({
  value = '',
  onChange,
  onClear,
  placeholder = 'Pesquisar...',
  className = 'flex-1 w-full',
}) {
  return (
    <div className={`relative ${className}`}>
      <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
      
      <input
        type="text"
        name="search"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full pl-10 pr-9 py-3 text-xs bg-gray-50/80 border border-gray-200/80 rounded-xl focus:outline-none focus:border-blue-500 focus:bg-white transition-all font-medium text-gray-800 placeholder-gray-400"
      />

      {value && onClear && (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-gray-400 hover:text-gray-600 rounded-md transition-colors cursor-pointer"
        >
          <FiX className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  )
}

