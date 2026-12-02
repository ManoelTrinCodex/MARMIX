class CardapioApiError extends Error {
  constructor(message, { code, status, details } = {}) {
    super(message)
    this.name = 'CardapioApiError'
    this.code = code || 'CARDAPIO_REQUEST_FAILED'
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
    throw new CardapioApiError(
      'O servidor retornou uma resposta inválida. Tente novamente.',
      { status: response.status }
    )
  }

  if (!response.ok || !payload?.success) {
    throw new CardapioApiError(
      payload?.error?.message || 'Não foi possível concluir a operação no cardápio.',
      {
        code: payload?.error?.code,
        status: response.status,
        details: payload?.error?.details,
      }
    )
  }

  return payload.data
}

export async function getCardapioItems(filters) {
  const query = new URLSearchParams({
    search: filters.search || '',
    status: filters.status || 'all',
    page: String(filters.page || 1),
    pageSize: String(filters.pageSize || 10),
  })
  if (filters.categoryId) query.set('categoryId', filters.categoryId)

  return requestJson(`/api/marmitex?${query.toString()}`)
}

export async function getCardapioItemDetails(itemId) {
  return requestJson(`/api/marmitex/${encodeURIComponent(itemId)}`)
}

export async function createCardapioItem(payload) {
  return requestJson('/api/marmitex', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateCardapioItem(itemId, payload) {
  return requestJson(`/api/marmitex/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function createProductCategory(payload) {
  return requestJson('/api/marmitex/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function discardTemporaryCardapioImage(imagePath) {
  return requestJson('/api/marmitex/images', {
    method: 'DELETE',
    body: JSON.stringify({ imagePath }),
  })
}

export async function deleteCardapioItem(itemId) {
  return requestJson(`/api/marmitex/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
  })
}
