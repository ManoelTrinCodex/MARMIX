'use client'

export function ToggleSwitch({ 
  checked, 
  onChange, 
  disabled = false, 
  size = 'md', 
  label 
}) {
  const sizeClasses = {
    sm: { track: 'w-7 h-4', thumb: 'w-3 h-3', translate: 'translate-x-3' },
    md: { track: 'w-9 h-5', thumb: 'w-4 h-4', translate: 'translate-x-4' },
    lg: { track: 'w-11 h-6', thumb: 'w-5 h-5', translate: 'translate-x-5' },
  }[size] || { track: 'w-9 h-5', thumb: 'w-4 h-4', translate: 'translate-x-4' }

  return (
    <label 
      className={`inline-flex items-center gap-2 select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      <div className="relative inline-flex items-center">
        <input
          type="checkbox"
          checked={!!checked}
          onChange={(e) => !disabled && onChange && onChange(e.target.checked)}
          disabled={disabled}
          className="sr-only peer"
        />
        {/* Trilho do Toggle */}
        <div
          className={`${sizeClasses.track} bg-gray-200 peer-checked:bg-emerald-500 rounded-full transition-colors duration-200 ease-in-out`}
        />
        {/* Bolinha do Toggle */}
        <div
          className={`absolute left-0.5 ${sizeClasses.thumb} bg-white rounded-full shadow-xs transform transition-transform duration-200 ease-in-out ${
            checked ? sizeClasses.translate : 'translate-x-0'
          }`}
        />
      </div>
      {label && <span className="text-xs font-semibold text-gray-700">{label}</span>}
    </label>
  )
}

