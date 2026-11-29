 

import { NextResponse } from 'next/server'
import { registerUser } from '@/modules/auth/repository/authRepository'
import { registerSchema } from '@/modules/auth/schemas/zodSchemas'
import { authRateLimiter } from '@/libs/redis/ratelimit'
import { AppError, getZodError } from '@/libs/errors/AppError'

export async function POST(request) {
  let body = null;

  try {
    const ip = request.ip ?? request.headers.get("x-forwarded-for") ?? "127.0.0.1"
    const { success, reset } = await authRateLimiter.limit(ip)

    if (!success) {
      return NextResponse.json(
        { success: false, error: { message: "Muitas tentativas.", code: "RATE_LIMIT", source: "api:auth:register" } },
        { status: 429, headers: { "Retry-After": String(reset) } }
      )
    }

    body = await request.json()
    const validation = registerSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: { message: getZodError(validation), code: "VALIDATION_ERROR", source: "api:auth:register" } },
        { status: 400 }
      )
    }

    const { email, password, name, phone, termsAccepted } = validation.data

    const data = await registerUser({ email, password, name, phone, termsAccepted })

    // Padrão de Sucesso
    return NextResponse.json({ success: true, user: data.user }, { status: 201 })

  } catch (error) {
    // ⚠️ PADRÃO DE CAPTURA DE ERRO ⚠️
    // Se for um AppError (veio do repositório), mantém os dados. Se for erro de JS, cria um genérico.
    const isAppError = error instanceof AppError || error.name === 'AppError';
    
    const errorResponse = {
      message: isAppError ? error.message : 'Erro interno ao realizar cadastro.',
      code: isAppError ? error.code : 'INTERNAL_SERVER_ERROR',
      source: isAppError ? error.source : 'api:auth:register', // <- Diz exatamente onde quebrou
      details: process.env.NODE_ENV === 'development' ? error.message : undefined // Exibe detalhes apenas no ambiente de dev
    }

    console.error(`🔴 [API ERROR] Origem: ${errorResponse.source} | Code: ${errorResponse.code}`, error);

    return NextResponse.json(
      { success: false, error: errorResponse },
      { status: error.status || 500 }
    )
  }
}
