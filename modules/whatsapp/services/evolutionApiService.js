import 'server-only'
import { AppError } from '@/libs/errors/AppError'
import { normalizeEvolutionConnectionState } from './evolutionConnectionState'

// Limites defensivos para a consulta da Evolution feita pelo servidor.
const responseSizeLimit = 32_000
const requestTimeoutMs = 8_000

// Obtém credenciais do ambiente server-side e impede URLs com credenciais embutidas.
function getEvolutionConfiguration() {
  const serverUrl = process.env.EVOLUTION_SERVER_URL?.trim()
  const apiKey = process.env.EVOLUTION_API_KEY?.trim()

  if (!serverUrl || !apiKey) {
    throw new AppError(
      'Configure EVOLUTION_SERVER_URL e EVOLUTION_API_KEY no servidor.',
      'EVOLUTION_CONFIGURATION_MISSING',
      'service:whatsapp:evolution-api',
      null,
      503
    )
  }

  let baseUrl
  try {
    baseUrl = new URL(serverUrl)
  } catch {
    throw new AppError(
      'EVOLUTION_SERVER_URL precisa ser uma URL válida.',
      'EVOLUTION_URL_INVALID',
      'service:whatsapp:evolution-api',
      null,
      500
    )
  }

  if (
    !['http:', 'https:'].includes(baseUrl.protocol) ||
    baseUrl.username ||
    baseUrl.password
  ) {
    throw new AppError(
      'A URL da Evolution deve usar HTTP(S) e não pode incluir credenciais.',
      'EVOLUTION_URL_INVALID',
      'service:whatsapp:evolution-api',
      null,
      500
    )
  }

  return { baseUrl, apiKey }
}

// Consulta o estado atual sem expor a chave da Evolution ao navegador.
export async function getEvolutionConnectionState(instanceName) {
  const { baseUrl, apiKey } = getEvolutionConfiguration()
  const endpoint = new URL(
    `/instance/connectionState/${encodeURIComponent(instanceName)}`,
    baseUrl
  )
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs)
  let response
  let responseText

  // O timeout evita manter a requisição da página aberta indefinidamente.
  try {
    response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        apikey: apiKey,
      },
      cache: 'no-store',
      signal: controller.signal,
    })
    responseText = await response.text()
  } catch (error) {
    if (controller.signal.aborted) {
      throw new AppError(
        'A consulta do estado da Evolution excedeu o tempo limite.',
        'EVOLUTION_STATUS_TIMEOUT',
        'service:whatsapp:evolution-api',
        null,
        504
      )
    }

    throw new AppError(
      'Não foi possível consultar o estado da instância na Evolution.',
      'EVOLUTION_STATUS_UNAVAILABLE',
      'service:whatsapp:evolution-api',
      error,
      502
    )
  } finally {
    clearTimeout(timeout)
  }

  // Valida tamanho e código HTTP antes de tentar interpretar o JSON.
  if (responseText.length > responseSizeLimit) {
    throw new AppError(
      'A resposta de estado da Evolution excedeu o tamanho permitido.',
      'EVOLUTION_STATUS_RESPONSE_TOO_LARGE',
      'service:whatsapp:evolution-api',
      null,
      502
    )
  }

  if (!response.ok) {
    throw new AppError(
      'A Evolution recusou a consulta do estado da instância.',
      'EVOLUTION_STATUS_HTTP_ERROR',
      'service:whatsapp:evolution-api',
      { status: response.status },
      502
    )
  }

  // Converte a resposta da Evolution para os estados internos conhecidos.
  let responseBody
  try {
    responseBody = JSON.parse(responseText)
  } catch {
    throw new AppError(
      'A Evolution retornou um estado que não é JSON válido.',
      'EVOLUTION_STATUS_RESPONSE_INVALID',
      'service:whatsapp:evolution-api',
      null,
      502
    )
  }

  const status = normalizeEvolutionConnectionState(responseBody, instanceName)
  if (!status) {
    const instance = Array.isArray(responseBody) ? responseBody[0]?.instance : responseBody?.instance
    throw new AppError(
      'A resposta de estado da Evolution não corresponde à instância solicitada.',
      'EVOLUTION_STATUS_CONTRACT_INVALID',
      'service:whatsapp:evolution-api',
      {
        responseKeys:
          responseBody && typeof responseBody === 'object'
            ? Object.keys(responseBody).slice(0, 30)
            : [],
        instanceKeys:
          instance && typeof instance === 'object' ? Object.keys(instance).slice(0, 30) : [],
      },
      502
    )
  }

  return status
}
