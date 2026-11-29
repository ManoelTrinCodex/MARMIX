// Traduz os estados da Evolution para os estados persistidos e apresentados pelo app.
const connectionStates = new Map([
  ['open', 'connected'],
  ['connecting', 'qr_pending'],
  ['close', 'disconnected'],
])

// Lê a resposta do endpoint connectionState e rejeita payloads de outra instância.
export function normalizeEvolutionConnectionState(responseBody, expectedInstanceName) {
  // Algumas versões/integrações envolvem a resposta em um array de item único.
  const payload = Array.isArray(responseBody)
    ? responseBody.length === 1
      ? responseBody[0]
      : null
    : responseBody
  const instance = payload?.instance || payload

  if (!instance || typeof instance !== 'object') {
    return null
  }

  if (
    typeof instance.instanceName === 'string' &&
    instance.instanceName !== expectedInstanceName
  ) {
    return null
  }

  if (typeof instance.state !== 'string') {
    return null
  }

  // Estado desconhecido não é convertido em um status de sucesso por padrão.
  return connectionStates.get(instance.state.toLowerCase()) || null
}
