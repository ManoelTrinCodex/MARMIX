'use client'

import { FiInfo } from 'react-icons/fi'

export function Input({
  label,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  maxLength,
  required = false,
  disabled = false,
  className = '',
  min,
  max,
  step,
  icon: Icon,
  iconColor = 'text-slate-400',
}) {
  return (
    <label className={`block text-sm font-medium text-slate-700 ${className}`}>
      <div className="flex items-center gap-1.5 mb-1.5">
        <span>{label}</span>
        {required && <span className="text-rose-500" aria-hidden="true">*</span>}
      </div>
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
            <Icon className={`h-5 w-5 ${iconColor}`} aria-hidden="true" />
          </div>
        )}
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          className={`w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed ${Icon ? 'pl-11' : ''}`}
        />
      </div>
      {maxLength && (
        <p className="mt-1.5 text-right text-[10px] text-slate-400">
          {value?.length || 0}/{maxLength}
        </p>
      )}
    </label>
  )
}

export function Select({
  label,
  name,
  value,
  onChange,
  options = [],
  placeholder,
  required = false,
  disabled = false,
  className = '',
  icon: Icon,
  iconColor = 'text-slate-400',
}) {
  return (
    <label className={`block text-sm font-medium text-slate-700 ${className}`}>
      <div className="flex items-center gap-1.5 mb-1.5">
        <span>{label}</span>
        {required && <span className="text-rose-500" aria-hidden="true">*</span>}
      </div>
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
            <Icon className={`h-5 w-5 ${iconColor}`} aria-hidden="true" />
          </div>
        )}
        <select
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          disabled={disabled}
          className={`w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed appearance-none ${Icon ? 'pl-11' : ''}`}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {/* Seta customizada */}
        <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none">
          <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
    </label>
  )
}

export function Textarea({
  label,
  value,
  onChange,
  rows = 4,
  maxLength,
  placeholder,
  required = false,
  className = '',
  icon: Icon,
  iconColor = 'text-slate-400',
}) {
  return (
    <label className={`block text-sm font-medium text-slate-700 ${className}`}>
      <div className="flex items-center gap-1.5 mb-1.5">
        <span>{label}</span>
        {required && <span className="text-rose-500" aria-hidden="true">*</span>}
      </div>
      <div className="relative">
        {Icon && (
          <div className="absolute top-3.5 left-0 flex items-center pl-3.5 pointer-events-none">
            <Icon className={`h-5 w-5 ${iconColor}`} aria-hidden="true" />
          </div>
        )}
        <textarea
          value={value}
          onChange={onChange}
          rows={rows}
          maxLength={maxLength}
          placeholder={placeholder}
          required={required}
          className={`w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 ${Icon ? 'pl-11' : ''}`}
        />
      </div>
      {maxLength && (
        <p className="mt-1.5 text-right text-[10px] text-slate-400">
          {value?.length || 0}/{maxLength}
        </p>
      )}
    </label>
  )
}

export function HelpText({ children, className = '' }) {
  return (
    <p className={`mt-1 text-xs text-slate-500 ${className}`}>
      {children}
    </p>
  )
}

export function SectionHeader({ icon: Icon, title, description, className = '', titleClassName = '', descriptionClassName = '' }) {
  return (
    <div className={`mb-5 flex items-center gap-3 ${className}`}>
      {Icon && (
        <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center">
          <Icon className="h-5 w-5 text-indigo-600" />
        </div>
      )}
      <div>
        <p className={`text-sm font-bold ${titleClassName || 'text-slate-800'}`}>{title}</p>
        {description && (
          <p className={`mt-1 text-xs ${descriptionClassName || 'text-slate-500'}`}>{description}</p>
        )}
      </div>
    </div>
  )
}

export function HelpTooltip({ message }) {
  return (
    <FiInfo
      className="h-3.5 w-3.5 text-slate-400 cursor-help"
      title={message}
    />
  )
}