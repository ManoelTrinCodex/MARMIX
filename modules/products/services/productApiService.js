class ProductApiError extends Error {
  constructor(message, { code, status, details } = {}) {
    super(message)
    this.name = 'ProductApiError'
    this.code = code || 'PRODUCT_REQUEST_FAILED'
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
    throw new ProductApiError(
      'O servidor retornou uma resposta inválida. Tente novamente.',
      { status: response.status }
    )
  }

  if (!response.ok || !payload?.success) {
    throw new ProductApiError(
      payload?.error?.message || 'Não foi possível concluir a operação no catálogo.',
      {
        code: payload?.error?.code,
        status: response.status,
        details: payload?.error?.details,
      }
    )
  }

  return payload.data
}

export async function getProducts(filters) {
  const query = new URLSearchParams({
    search: filters.search || '',
    status: filters.status || 'all',
    page: String(filters.page || 1),
    pageSize: String(filters.pageSize || 10),
  })
  if (filters.categoryId) query.set('categoryId', filters.categoryId)

  return requestJson(`/api/products?${query.toString()}`)
}

export async function getProductDetails(productId) {
  return requestJson(`/api/products/${encodeURIComponent(productId)}`)
}

export async function createProduct(payload) {
  return requestJson('/api/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateProduct(productId, payload) {
  return requestJson(`/api/products/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function archiveProduct(productId) {
  return requestJson(`/api/products/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'archived' }),
  })
}

export async function createProductCategory(payload) {
  return requestJson('/api/products/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function discardTemporaryProductImage(imagePath) {
  return requestJson('/api/products/images', {
    method: 'DELETE',
    body: JSON.stringify({ imagePath }),
  })
}

export async function deleteProduct(productId) {
  return requestJson(`/api/products/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
  })
}
