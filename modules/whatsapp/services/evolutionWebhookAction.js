// Só estados que confirmam uma instância existente devem pular a criação.
const reconnectableStatuses = new Set(['disconnected', 'qr_pending'])

export function getEvolutionWebhookAction(connection) {
  return connection && reconnectableStatuses.has(connection.status)
    ? 'reconnect'
    : 'create_or_reconnect'
}
