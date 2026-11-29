class CompanyApiError extends Error {
  constructor(message, { code, status, details } = {}) {
    super(message)
    this.name = 'CompanyApiError'
    this.code = code || 'COMPANY_REQUEST_FAILED'
    this.status = status || 500
    this.details = details
  }
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    cache: 'no-store',
  })

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new CompanyApiError(
      'O servidor retornou uma resposta inválida. Tente novamente.',
      { status: response.status }
    )
  }

  if (!response.ok || !payload?.success) {
    throw new CompanyApiError(
      payload?.error?.message || 'Não foi possível carregar os dados da empresa.',
      {
        code: payload?.error?.code,
        status: response.status,
        details: payload?.error?.details,
      }
    )
  }

  return payload.data
}

export function getCompany() {
  return requestJson('/api/settings/company')
}

export function saveCompany(payload) {
  return requestJson('/api/settings/company', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function discardTemporaryCompanyImage(imagePath) {
  return requestJson('/api/settings/company/images', {
    method: 'DELETE',
    body: JSON.stringify({ imagePath }),
  })
}
