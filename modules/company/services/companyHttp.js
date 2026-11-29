import { NextResponse } from 'next/server'
import { AppError, getZodError } from '@/libs/errors/AppError'

export async function readCompanyJsonBody(request) {
  try {
    return await request.json()
  } catch {
    throw new AppError(
      'O corpo da solicitação precisa ser um JSON válido.',
      'INVALID_JSON',
      'api:settings:company',
      null,
      400
    )
  }
}

export function companyValidationError(validation) {
  return new AppError(
    getZodError(validation),
    'VALIDATION_ERROR',
    'api:settings:company',
    validation.error.flatten(),
    400
  )
}

export function companyErrorResponse(error) {
  let normalizedError = error

  if (['42P01', 'PGRST204', 'PGRST205'].includes(error?.code)) {
    normalizedError = new AppError(
      'A tabela de dados da empresa não foi encontrada. Execute o script supabase_complementar.sql no Supabase.',
      'COMPANY_SCHEMA_NOT_READY',
      'api:settings:company',
      error,
      503
    )
  }

  const isAppError =
    normalizedError instanceof AppError || normalizedError?.name === 'AppError'
  const payload = {
    success: false,
    error: {
      message: isAppError
        ? normalizedError.message
        : 'Ocorreu um erro ao acessar os dados da empresa.',
      code: isAppError ? normalizedError.code : 'INTERNAL_SERVER_ERROR',
      details:
        process.env.NODE_ENV === 'development'
          ? normalizedError?.details || normalizedError?.message
          : undefined,
    },
  }

  console.error(
    `[API SETTINGS COMPANY] ${payload.error.code}: ${payload.error.message}`,
    error
  )

  return NextResponse.json(payload, {
    status: isAppError ? normalizedError.status : 500,
    headers: { 'Cache-Control': 'no-store' },
  })
}
