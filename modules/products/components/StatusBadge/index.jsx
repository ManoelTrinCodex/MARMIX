'use client'

import { FiCheckCircle, FiAlertCircle, FiArchive } from 'react-icons/fi'

const statusPresentation = {
  available: {
    label: 'Disponível',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    Icon: FiCheckCircle,
  },
  unavailable: {
    label: 'Indisponível',
    className: 'border-amber-200 bg-amber-50 text-amber-700',
    Icon: FiAlertCircle,
  },
  archived: {
    label: 'Arquivado',
    className: 'border-slate-200 bg-slate-100 text-slate-600',
    Icon: FiArchive,
  },
}

export function StatusBadge({ status }) {
  const presentation = statusPresentation[status] || {
    label: 'Desconhecido',
    className: 'border-gray-200 bg-gray-100 text-gray-600',
    Icon: FiAlertCircle,
  }
  const { Icon } = presentation

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${presentation.className}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {presentation.label}
    </span>
  )
}