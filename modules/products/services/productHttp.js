import { NextResponse } from 'next/server'
import { AppError, getZodError } from '@/libs/errors/AppError'

export async function readJsonBody(request) {
  try {
    return await request.json()
  } catch {
    throw new AppError(
      'O corpo da solicitação precisa ser um JSON válido.',
      'INVALID_JSON',
      'api:products',
      null,
      400
    )
  }
}

export function validationError(validation) {
  return new AppError(
    getZodError(validation),
    'VALIDATION_ERROR',
    'api:products',
    validation.error.flatten(),
    400
  )
}

export function productErrorResponse(error) {
  let normalizedError = error

  if (['42P01', 'PGRST204', 'PGRST205'].includes(error?.code)) {
    normalizedError = new AppError(
      'As tabelas do catálogo não foram encontradas. Execute o script supabase_complementar.sql no Supabase.',
      'PRODUCT_SCHEMA_NOT_READY',
      'api:products',
      error,
      503
    )
  } else if (
    error?.code === '23505' &&
    /products_admin_sku_uidx/i.test(`${error.message || ''} ${error.details || ''}`)
  ) {
    normalizedError = new AppError(
      'Este SKU já está sendo usado em outro produto.',
      'PRODUCT_SKU_CONFLICT',
      'api:products',
      error,
      409
    )
  } else if (error?.code === '23505') {
    normalizedError = new AppError(
      'Já existe um registro de catálogo com esses dados.',
      'PRODUCT_CATALOG_CONFLICT',
      'api:products',
      error,
      409
    )
  } else if (error?.code === '23503') {
    normalizedError = new AppError(
      'A categoria informada não pertence a este catálogo ou não pode ser removida.',
      'PRODUCT_REFERENCE_INVALID',
      'api:products',
      error,
      400
    )
  }

  const isAppError =
    normalizedError instanceof AppError || normalizedError?.name === 'AppError'
  const status = isAppError ? normalizedError.status : 500
  const details =
    normalizedError?.code === 'PRODUCT_PROMPT_SAVE_FAILED'
      ? { productId: normalizedError.details?.productId }
      : process.env.NODE_ENV === 'development'
        ? normalizedError?.details || normalizedError?.message
        : undefined
  const payload = {
    success: false,
    error: {
      message: isAppError
        ? normalizedError.message
        : 'Ocorreu um erro interno ao acessar o catálogo.',
      code: isAppError ? normalizedError.code : 'INTERNAL_SERVER_ERROR',
      details,
    },
  }

  console.error(
    `[API PRODUCTS] ${payload.error.code}: ${payload.error.message}`,
    error
  )

  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}
