import { FiCheck } from 'react-icons/fi'

export function Requirement({ met, text }) {
  return (
    <div 
      className={`flex items-center gap-2.5 text-[0.8rem] transition-all duration-300 ${
        met ? 'text-[#2c4c70] font-bold' : 'text-gray-500 font-medium'
      }`}
    >
      {/* Container do ícone com tamanho fixo para alinhar o texto perfeitamente */}
      <div className={`flex items-center justify-center w-5 h-5 rounded-full transition-all duration-300 flex-shrink-0 ${
        met ? 'bg-emerald-100/60' : 'bg-transparent'
      }`}>
        {met ? (
          <FiCheck className="w-3.5 h-3.5 text-emerald-600 drop-shadow-sm" strokeWidth={3} />
        ) : (
          <div className="w-1.5 h-1.5 rounded-full bg-gray-300" />
        )}
      </div>
      
      <span className="truncate tracking-wide">{text}</span>
    </div>
  )
}
