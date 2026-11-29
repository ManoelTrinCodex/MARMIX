'use client'

import React from 'react'

export function Textarea({
  label,
  error,
  leftIcon: LeftIcon,
  className = '',
  inputClassName = '',
  labelClassName = '',
  iconColor = 'text-gray-400',
  rows = 4,
  ...props
}) {
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label className={`block text-sm font-medium mb-1 ${labelClassName}`}>
          {label}
        </label>
      )}

      <div className="relative">
        {LeftIcon && (
          <span className={`absolute top-3 left-3.5 flex items-center pointer-events-none ${iconColor}`}>
            <LeftIcon className="w-5 h-5" />
          </span>
        )}

        <textarea
          {...props}
          rows={rows}
          className={`w-full py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 transition duration-200 resize-y
            ${LeftIcon ? 'pl-11' : 'px-4'}
            pr-4
            ${
              error
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:ring-blue-500 focus:border-transparent'
            }
            ${inputClassName}
          `}
        />
      </div>

      {error && (
        <span className="text-xs text-red-500 mt-1 block">
          {error}
        </span>
      )}
    </div>
  )
}