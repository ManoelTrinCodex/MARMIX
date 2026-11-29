// Campos permitidos na inspeção de diagnóstico, sem registrar conteúdo sensível do QR.
const inspectedKeys = [
  'body',
  'data',
  'result',
  'response',
  'json',
  'instance',
  'qrcode',
  'base64',
  'status',
]
// Estados que podem ser exibidos em diagnósticos sem incluir dados privados.
const safeStatuses = new Set(['connecting', 'open', 'connected', 'close', 'closed'])
const base64Pattern = /^[A-Za-z0-9+/]+={0,2}$/

function normalizeQrCode(value) {
  if (typeof value !== 'string') return value

  const qrCode = value.trim()
  if (qrCode.startsWith('data:image/')) return qrCode

  const base64 = qrCode.replace(/\s+/g, '')
  if (!base64Pattern.test(base64) || base64.length % 4 === 1) return value

  const image = Buffer.from(base64, 'base64')
  if (
    image.length >= 8 &&
    image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return `data:image/png;base64,${base64}`
  }
  if (
    image.length >= 3 &&
    image[0] === 0xff &&
    image[1] === 0xd8 &&
    image[2] === 0xff
  ) {
    return `data:image/jpeg;base64,${base64}`
  }
  if (
    image.length >= 12 &&
    image.toString('ascii', 0, 4) === 'RIFF' &&
    image.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return `data:image/webp;base64,${base64}`
  }

  return value
}

// Resume recursivamente o formato da resposta sem copiar valores potencialmente sensíveis.
function describeValue(value, key = '', depth = 0) {
  if (Array.isArray(value)) {
    return {
      type: 'array',
      length: value.length,
      firstItem: value.length && depth < 4 ? describeValue(value[0], '', depth + 1) : undefined,
    }
  }

  if (value === null) {
    return { type: 'null' }
  }

  if (typeof value === 'string') {
    if (key === 'status' && safeStatuses.has(value.toLowerCase())) {
      return { type: 'string', value: value.toLowerCase() }
    }

    return {
      type: 'string',
      length: value.length,
      format:
        value.startsWith('data:image/')
          ? 'image-data-url'
          : value.startsWith('{')
            ? 'json-object-string'
            : value.startsWith('[')
              ? 'json-array-string'
              : undefined,
    }
  }

  if (typeof value !== 'object') {
    return { type: typeof value }
  }

  const keys = Object.keys(value)
  const description = { type: 'object', keys: keys.slice(0, 40) }

  if (depth < 4) {
    const fields = {}
    for (const nestedKey of inspectedKeys) {
      if (Object.prototype.hasOwnProperty.call(value, nestedKey)) {
        fields[nestedKey] = describeValue(value[nestedKey], nestedKey, depth + 1)
      }
    }
    if (Object.keys(fields).length) {
      description.fields = fields
    }
  }

  return description
}

export function describeEvolutionWebhookResponse(responseBody) {
  return describeValue(responseBody)
}

// Converte os formatos usados pelo n8n e pela Evolution para um único contrato interno.
export function normalizeEvolutionWebhookResponse(responseBody) {
  let payload = responseBody

  // Só aceita array com um item para evitar escolher uma resposta ambígua.
  if (Array.isArray(payload)) {
    if (payload.length !== 1) {
      return null
    }

    payload = payload[0]
  }

  if (!payload || typeof payload !== 'object') {
    return null
  }

  if ('success' in payload || 'instanceName' in payload) {
    const directStatus =
      typeof payload.status === 'string' ? payload.status.trim().toLowerCase() : null

    // Normaliza estados da resposta direta e associa o QR somente ao estado pendente.
    if (
      payload.success === true &&
      ['connecting', 'qr_pending'].includes(directStatus)
    ) {
      return {
        ...payload,
        status: 'qr_pending',
        qrCode: normalizeQrCode(payload.qrCode ?? payload.qrcode?.base64),
      }
    }

    if (payload.success === true && directStatus === 'open') {
      return {
        ...payload,
        status: 'connected',
        qrCode: undefined,
      }
    }

    return payload
  }

  const instanceName = payload.instance?.instanceName
  const providerStatus =
    typeof payload.instance?.status === 'string'
      ? payload.instance.status.toLowerCase()
      : null

  if (typeof instanceName !== 'string' || !instanceName) {
    return null
  }

  // Para o formato original da Evolution, estado open significa conexão concluída.
  if (providerStatus === 'open' || providerStatus === 'connected') {
    return {
      success: true,
      instanceName,
      status: 'connected',
    }
  }

  // A resposta da Evolution pode trazer o QR em qrcode.base64.
  if (providerStatus === 'connecting') {
    return {
      success: true,
      instanceName,
      status: 'qr_pending',
      qrCode: normalizeQrCode(payload.qrcode?.base64),
    }
  }

  return null
}
