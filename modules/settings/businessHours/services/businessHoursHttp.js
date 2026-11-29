import { NextResponse } from 'next/server'
import { AppError, getZodError } from '@/libs/errors/AppError'

export async function readBusinessHoursBody(request) {
  try {
    return await request.json()
  } catch {
    throw new AppError(
      'O corpo da solicitação precisa ser um JSON válido.',
      'INVALID_JSON',
      'api:settings:business-hours',
      null,
      400
    )
  }
}

export function businessHoursValidationError(validation) {
  return new AppError(
    getZodError(validation),
    'VALIDATION_ERROR',
    'api:settings:business-hours',
    validation.error.flatten(),
    400
  )
}

export function businessHoursErrorResponse(error) {
  let normalizedError = error

  if (['42P01', 'PGRST202', 'PGRST204', 'PGRST205'].includes(error?.code)) {
    normalizedError = new AppError(
      'O schema de horários não está atualizado. Execute novamente o script supabase_complementar.sql.',
      'BUSINESS_HOURS_SCHEMA_NOT_READY',
      'api:settings:business-hours',
      error,
      503
    )
  } else if (error?.code === '22023') {
    normalizedError = new AppError(
      'Revise o fuso horário e os intervalos: cada janela deve ser válida e não pode se sobrepor.',
      'INVALID_BUSINESS_HOURS',
      'api:settings:business-hours',
      error,
      400
    )
  } else if (error?.code === '42501') {
    normalizedError = new AppError(
      'Somente o administrador raiz pode salvar esses horários.',
      'SETTINGS_ADMIN_REQUIRED',
      'api:settings:business-hours',
      error,
      403
    )
  }

  const isAppError =
    normalizedError instanceof AppError || normalizedError?.name === 'AppError'
  const details =
    process.env.NODE_ENV === 'development'
      ? normalizedError?.details || normalizedError?.message
      : undefined
  const payload = {
    success: false,
    error: {
      message: isAppError
        ? normalizedError.message
        : 'Ocorreu um erro ao acessar os horários de funcionamento.',
      code: isAppError ? normalizedError.code : 'INTERNAL_SERVER_ERROR',
      details,
    },
  }

  console.error(
    `[API SETTINGS] ${payload.error.code}: ${payload.error.message}`,
    error
  )

  return NextResponse.json(payload, {
    status: isAppError ? normalizedError.status : 500,
    headers: { 'Cache-Control': 'no-store' },
  })
}
