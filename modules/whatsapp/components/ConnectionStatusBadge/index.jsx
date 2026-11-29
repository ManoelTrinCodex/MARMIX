import {
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiLoader,
  FiWifiOff,
} from 'react-icons/fi'

// Centraliza o rótulo, a cor e o ícone de cada status conhecido.
const statusPresentation = {
  pending_setup: {
    label: 'Aguardando integração',
    className: 'border-amber-200 bg-amber-50 text-amber-700',
    Icon: FiClock,
  },
  creating: {
    label: 'Criando instância',
    className: 'border-blue-200 bg-blue-50 text-blue-700',
    Icon: FiLoader,
  },
  qr_pending: {
    label: 'Aguardando leitura do QR',
    className: 'border-blue-200 bg-blue-50 text-blue-700',
    Icon: FiClock,
  },
  connected: {
    label: 'Conectado',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    Icon: FiCheckCircle,
  },
  disconnected: {
    label: 'Desconectado',
    className: 'border-gray-200 bg-gray-100 text-gray-600',
    Icon: FiWifiOff,
  },
  error: {
    label: 'Atenção necessária',
    className: 'border-red-200 bg-red-50 text-red-700',
    Icon: FiAlertCircle,
  },
}

// Apresenta o status atual; valores ainda não mapeados usam uma indicação neutra.
export function ConnectionStatusBadge({ status }) {
  const presentation = statusPresentation[status] || {
    label: 'Não configurado',
    className: 'border-gray-200 bg-gray-100 text-gray-600',
    Icon: FiWifiOff,
  }
  const { Icon } = presentation

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${presentation.className}`}
    >
      <Icon className={`h-3.5 w-3.5 ${status === 'creating' ? 'animate-spin' : ''}`} />
      {presentation.label}
    </span>
  )
}
