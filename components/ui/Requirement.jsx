import { FiCheck } from 'react-icons/fi'

export function Requirement({ met, text }) {
  return (
    <div 
      className={`flex items-center gap-2 text-xs transition-all duration-300 ${
        met ? 'text-[#10b981] font-semibold' : 'text-slate-500 font-medium'
      }`}
    >
      {met ? (
        <FiCheck className="w-3.5 h-3.5 flex-shrink-0" />
      ) : (
        // Centraliza a bolinha com margem para alinhar perfeitamente com o check
        <div className="w-1.5 h-1.5 rounded-full bg-slate-300 mx-[4px] flex-shrink-0" />
      )}
      <span className="truncate tracking-wide">{text}</span>
    </div>
  )
}
