import { NextResponse } from 'next/server'
import { AppError, getZodError } from '@/libs/errors/AppError'

export async function readJsonBody(request) {
  try {
    return await request.json()
  } catch {
    throw new AppError(
      'O corpo da solicitação precisa ser um JSON válido.',
      'INVALID_JSON',
      'api:marmitex',
      null,
      400
    )
  }
}

export function validationError(validation) {
  return new AppError(
    getZodError(validation),
    'VALIDATION_ERROR',
    'api:marmitex',
    validation.error.flatten(),
    400
  )
}

export function productErrorResponse(error) {
  let normalizedError = error

  if (['42P01', 'PGRST204', 'PGRST205'].includes(error?.code)) {
    normalizedError = new AppError(
        'As tabelas do cardápio não foram encontradas. Execute o script supabase.sql no Supabase.',
      'CARDAPIO_SCHEMA_NOT_READY',
      'api:marmitex',
      error,
      503
    )
  } else if (error?.code === '23505') {
    normalizedError = new AppError(
      'Já existe um item de cardápio com esses dados.',
      'CARDAPIO_CATALOG_CONFLICT',
      'api:marmitex',
      error,
      409
    )
  } else if (error?.code === '23503') {
    normalizedError = new AppError(
      'A categoria informada não pertence a este cardápio ou não pode ser removida.',
      'CARDAPIO_REFERENCE_INVALID',
      'api:marmitex',
      error,
      400
    )
  }

  const isAppError =
    normalizedError instanceof AppError || normalizedError?.name === 'AppError'
  const status = isAppError ? normalizedError.status : 500
  const details =
    normalizedError?.code === 'CARDAPIO_PROMPT_SAVE_FAILED'
      ? { productId: normalizedError.details?.productId }
      : process.env.NODE_ENV === 'development'
        ? normalizedError?.details || normalizedError?.message
        : undefined
  const payload = {
    success: false,
    error: {
      message: isAppError
        ? normalizedError.message
        : 'Ocorreu um erro interno ao acessar o cardápio.',
      code: isAppError ? normalizedError.code : 'INTERNAL_SERVER_ERROR',
      details,
    },
  }

  console.error(
    `[API MARMITEX] ${payload.error.code}: ${payload.error.message}`,
    error
  )

  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}
