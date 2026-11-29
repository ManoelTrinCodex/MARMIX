

import { NextResponse } from 'next/server'
import { authenticateUser } from '@/modules/auth/repository/authRepository'
import { loginSchema } from '@/modules/auth/schemas/zodSchemas'
import { authRateLimiter } from '@/libs/redis/ratelimit'
import { AppError, getZodError } from '@/libs/errors/AppError' // <-- Nossa fábrica de erros

export async function POST(request) {
  let body = null;

  try {
    // 1. Proteção contra ataques de força bruta / robôs (Rate Limiting por IP)
    const ip = request.ip ?? request.headers.get("x-forwarded-for") ?? "127.0.0.1"
    
    const { success, reset } = await authRateLimiter.limit(ip)

    if (!success) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            message: "Muitas tentativas de login. Tente novamente mais tarde.", 
            code: "RATE_LIMIT", 
            source: "api:auth:login" 
          } 
        },
        { 
          status: 429, 
          headers: { "Retry-After": String(reset) } 
        }
      )
    }

    body = await request.json()

    // 2. Validação instantânea e estruturada
    const validation = loginSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { 
          success: false, 
          error: {
            message: getZodError(validation),
            code: "VALIDATION_ERROR",
            source: "api:auth:login"
          }
        },
        { status: 400 }
      )
    }

    const { email, password } = validation.data

    // 3. O authenticateUser (Repositório) retorna um objeto do Supabase contendo { user, session }
    const authData = await authenticateUser(email, password)

    // 4. Retorno de Sucesso (incluindo explicitamente o 'user' no JSON de resposta)
    return NextResponse.json(
      { 
        success: true, 
        user: authData.user 
      }, 
      { status: 200 }
    )

  } catch (error) {
    // ⚠️ PADRÃO DE CAPTURA DE ERRO DA API
    const isAppError = error instanceof AppError || error.name === 'AppError';
    
    const errorResponse = {
      message: isAppError ? error.message : 'Erro interno ao realizar login.',
      code: isAppError ? error.code : 'INTERNAL_SERVER_ERROR',
      source: isAppError ? error.source : 'api:auth:login', // <-- Flag da rota
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }

    // Console colorido no terminal do seu servidor
    console.error(`🔴 [API ERROR] Origem: ${errorResponse.source} | Code: ${errorResponse.code}`, error);

    return NextResponse.json(
      { success: false, error: errorResponse },
      { status: isAppError && error.code === 'SUPABASE_LOGIN_ERROR' ? 401 : (error.status || 500) }
    )
  }
}


