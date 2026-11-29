import 'server-only'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { AppError } from '@/libs/errors/AppError'
import {
  describeEvolutionWebhookResponse,
  normalizeEvolutionWebhookResponse,
} from './evolutionWebhookResponse'

// Define o formato mínimo que a resposta normalizada do n8n precisa cumprir.
const webhookResponseSchema = z.object({
  success: z.literal(true),
  instanceName: z.string().min(1),
  status: z.enum(['qr_pending', 'connected']),
  qrCode: z.string().max(512_000).optional(),
})

// Aceita apenas QR Codes de imagem em base64; outros conteúdos não são exibidos ao usuário.
const qrCodePattern = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/

// Lê a configuração privada do servidor e valida a URL antes de fazer a chamada.
function getWebhookConfiguration() {
  const webhookUrl =
    process.env.N8N_EVOLUTION_WEBHOOK_URL ||
    (process.env.N8N_WEBHOOK_URL
      ? `${process.env.N8N_WEBHOOK_URL.replace(/\/+$/, '')}/webhook/gerar-instancia`
      : null)
  const webhookSecret = (
    process.env.N8N_EVOLUTION_WEBHOOK_SECRET ||
    process.env.WEBHOOK_SECRET
  )?.trim()

  if (!webhookUrl || !webhookSecret) {
    throw new AppError(
      'Configure a URL do webhook n8n e WEBHOOK_SECRET no servidor.',
      'N8N_WEBHOOK_CONFIGURATION_MISSING',
      'service:whatsapp:evolution',
      null,
      503
    )
  }

  let endpoint
  try {
    endpoint = new URL(webhookUrl)
  } catch {
    throw new AppError(
      'N8N_EVOLUTION_WEBHOOK_URL precisa ser uma URL válida.',
      'N8N_WEBHOOK_URL_INVALID',
      'service:whatsapp:evolution',
      null,
      500
    )
  }

  if (
    !['http:', 'https:'].includes(endpoint.protocol) ||
    endpoint.username ||
    endpoint.password
  ) {
    throw new AppError(
      'O webhook n8n deve usar HTTP(S) e não pode incluir credenciais na URL.',
      'N8N_WEBHOOK_URL_INVALID',
      'service:whatsapp:evolution',
      null,
      500
    )
  }

  return { endpoint, webhookSecret }
}

/**
 * Solicita ao n8n criar ou reconectar a instância e valida toda a resposta recebida.
 * O QR é devolvido apenas em memória enquanto a conexão aguarda leitura.
 */
export async function createOrReconnectEvolutionInstance(
  connection,
  action = 'create_or_reconnect'
) {
  const { endpoint, webhookSecret } = getWebhookConfiguration()
  const requestId = randomUUID()
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 30_000)
  let response
  let responseText

  // Envia identificadores estáveis para o fluxo poder reconhecer e repetir a mesma operação.
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${webhookSecret}`,
        'Content-Type': 'application/json',
        'X-Request-Id': requestId,
      },
      body: JSON.stringify({
        version: 1,
        action,
        requestId,
        idempotencyKey: connection.id,
        connectionId: connection.id,
        tenantId: connection.admin_id,
        instanceName: connection.instance_name,
        phoneNumber: connection.phone_number,
        provider: connection.provider,
      }),
      cache: 'no-store',
      signal: controller.signal,
    })

    // Limita a resposta antes e depois da leitura para evitar payloads excessivos.
    const contentLength = Number(response.headers.get('content-length') || 0)
    if (contentLength > 512_000) {
      throw new AppError(
        'A resposta do webhook excedeu o tamanho permitido.',
        'N8N_WEBHOOK_RESPONSE_TOO_LARGE',
        'service:whatsapp:evolution',
        null,
        502
      )
    }

    responseText = await response.text()
    if (responseText.length > 512_000) {
      throw new AppError(
        'A resposta do webhook excedeu o tamanho permitido.',
        'N8N_WEBHOOK_RESPONSE_TOO_LARGE',
        'service:whatsapp:evolution',
        null,
        502
      )
    }
  } catch (error) {
    if (error instanceof AppError) {
      throw error
    }

    if (controller.signal.aborted) {
      throw new AppError(
        'O webhook n8n excedeu o tempo limite de 30 segundos.',
        'N8N_WEBHOOK_TIMEOUT',
        'service:whatsapp:evolution',
        null,
        504
      )
    }

    throw new AppError(
      'Não foi possível comunicar com o webhook n8n.',
      'N8N_WEBHOOK_UNAVAILABLE',
      'service:whatsapp:evolution',
      error,
      502
    )
  } finally {
    clearTimeout(timeout)
  }

  if (!response.ok) {
    throw new AppError(
      'O webhook n8n recusou a solicitação de conexão.',
      'N8N_WEBHOOK_HTTP_ERROR',
      'service:whatsapp:evolution',
      { status: response.status },
      502
    )
  }

  // Converte JSON inválido em erro explícito, sem aceitar sucesso aparente.
  let responseBody
  try {
    responseBody = JSON.parse(responseText)
  } catch {
    throw new AppError(
      'O webhook n8n retornou uma resposta que não é JSON válido.',
      'N8N_WEBHOOK_RESPONSE_INVALID',
      'service:whatsapp:evolution',
      null,
      502
    )
  }

  // O n8n pode devolver a resposta direta ou o formato original da Evolution.
  const normalizedResponse = normalizeEvolutionWebhookResponse(responseBody)
  const validation = webhookResponseSchema.safeParse(normalizedResponse)
  if (!validation.success) {
    throw new AppError(
      'A resposta do webhook n8n não corresponde ao contrato de conexão.',
      'N8N_WEBHOOK_CONTRACT_INVALID',
      'service:whatsapp:evolution',
      {
        validationIssues: validation.error.issues.map(({ code, path }) => ({ code, path })),
        responseShape: describeEvolutionWebhookResponse(responseBody),
      },
      502
    )
  }

  const result = validation.data
  // Impede que um webhook associado a outra instância seja salvo neste espaço.
  if (result.instanceName !== connection.instance_name) {
    throw new AppError(
      'O webhook n8n retornou uma instância diferente da solicitada.',
      'N8N_WEBHOOK_INSTANCE_MISMATCH',
      'service:whatsapp:evolution',
      null,
      502
    )
  }

  // QR inválido não deve chegar ao navegador nem ser tratado como conexão pendente.
  if (result.status === 'qr_pending' && !qrCodePattern.test(result.qrCode || '')) {
    throw new AppError(
      'O webhook n8n não retornou um QR Code de imagem válido.',
      'N8N_WEBHOOK_QR_INVALID',
      'service:whatsapp:evolution',
      { responseShape: describeEvolutionWebhookResponse(responseBody) },
      502
    )
  }

  return {
    status: result.status,
    // Não há motivo para expor ou reter QR quando a instância já está conectada.
    qrCode: result.status === 'qr_pending' ? result.qrCode : null,
  }
}
