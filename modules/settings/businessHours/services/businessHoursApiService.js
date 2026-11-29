async function requestBusinessHours(url, options = {}) {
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
    throw new Error('O servidor retornou uma resposta inválida. Tente novamente.')
  }

  if (!response.ok || !payload?.success) {
    const error = new Error(
      payload?.error?.message || 'Não foi possível salvar os horários.'
    )
    error.code = payload?.error?.code || 'BUSINESS_HOURS_REQUEST_FAILED'
    throw error
  }

  return payload.data
}

export function getBusinessHours() {
  return requestBusinessHours('/api/settings/business-hours')
}

export function saveBusinessHours(payload) {
  return requestBusinessHours('/api/settings/business-hours', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}
