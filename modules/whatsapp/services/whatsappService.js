import { AppError } from '@/libs/errors/AppError'

// Centraliza as chamadas do navegador à API interna e traduz erros HTTP em AppError.
async function requestWhatsAppConnection(method, body) {
  const response = await fetch('/api/integrations/whatsapp', {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    // O status da conexão pode mudar enquanto o QR é lido; não reutilize respostas em cache.
    cache: 'no-store',
  })
  const data = await response.json()

  if (!response.ok) {
    const error = data.error || {}
    throw new AppError(
      error.message || 'Não foi possível acessar a conexão do WhatsApp.',
      error.code || 'WHATSAPP_API_ERROR',
      error.source || 'service:whatsapp',
      error.details,
      response.status
    )
  }

  return data
}

// Busca a conexão persistida e, quando aplicável, o estado sincronizado pela API.
export async function getWhatsAppConnectionService() {
  const data = await requestWhatsAppConnection('GET')
  return data.connection
}

// Envia o telefone para a API, que valida, persiste e inicia a conexão no servidor.
export function saveWhatsAppPhoneService(phoneNumber) {
  return requestWhatsAppConnection('POST', { phoneNumber })
}
