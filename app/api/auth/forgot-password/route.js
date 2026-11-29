// import { NextResponse } from 'next/server'
// import { sendPasswordResetEmail } from '@/modules/auth/repository/authRepository'
// import { forgotPasswordSchema } from '@/modules/auth/schemas/zodSchemas'
// import { authRateLimiter } from '@/libs/redis/ratelimit'

// export async function POST(request) {
//   try {
//     // 1. Rate Limit por IP
//     const ip = request.ip ?? request.headers.get("x-forwarded-for") ?? "127.0.0.1"
//     const { success, reset } = await authRateLimiter.limit(`forgot:${ip}`)

//     if (!success) {
//       return NextResponse.json(
//         { success: false, error: "Muitas solicitações. Tente novamente mais tarde." },
//         { status: 429, headers: { "Retry-After": String(reset) } }
//       )
//     }

//     // 2. Extração e validação dos dados
//     const body = await request.json()
//     const validation = forgotPasswordSchema.safeParse(body)

//     if (!validation.success) {
//       return NextResponse.json(
//         { success: false, error: validation.error.errors[0].message },
//         { status: 400 }
//       )
//     }

//     const { email } = validation.data

//     // 3. Dispara o envio de e-mail pelo Supabase
//     await sendPasswordResetEmail(email)

//     return NextResponse.json({ success: true }, { status: 200 })

//   } catch (error) {
//     return NextResponse.json(
//       { success: false, error: error.message || 'Erro ao processar solicitação.' },
//       { status: 400 }
//     )
//   }
// }



import { NextResponse } from 'next/server'
import { sendPasswordResetEmail } from '@/modules/auth/repository/authRepository'
import { forgotPasswordSchema } from '@/modules/auth/schemas/zodSchemas'
import { authRateLimiter } from '@/libs/redis/ratelimit'
import { AppError, getZodError } from '@/libs/errors/AppError' // <-- Nossa fábrica de erros

export async function POST(request) {
  let body = null;

  try {
    // 1. Rate Limit por IP
    const ip = request.ip ?? request.headers.get("x-forwarded-for") ?? "127.0.0.1"
    const { success, reset } = await authRateLimiter.limit(`forgot:${ip}`)

    if (!success) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            message: "Muitas solicitações. Tente novamente mais tarde.", 
            code: "RATE_LIMIT", 
            source: "api:auth:forgotPassword" 
          } 
        },
        { status: 429, headers: { "Retry-After": String(reset) } }
      )
    }

    // 2. Extração e validação dos dados
    body = await request.json()
    const validation = forgotPasswordSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { 
          success: false, 
          error: {
            message: getZodError(validation),
            code: "VALIDATION_ERROR",
            source: "api:auth:forgotPassword"
          }
        },
        { status: 400 }
      )
    }

    const { email } = validation.data

    // 3. Dispara o envio de e-mail pelo Supabase
    await sendPasswordResetEmail(email)

    return NextResponse.json({ success: true }, { status: 200 })

  } catch (error) {
    // ⚠️ PADRÃO DE CAPTURA DE ERRO DA API
    const isAppError = error instanceof AppError || error.name === 'AppError';
    
    const errorResponse = {
      message: isAppError ? error.message : 'Erro ao processar solicitação de recuperação.',
      code: isAppError ? error.code : 'INTERNAL_SERVER_ERROR',
      source: isAppError ? error.source : 'api:auth:forgotPassword', // <-- Flag da rota
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }

    // Console colorido no terminal do seu servidor
    console.error(`🔴 [API ERROR] Origem: ${errorResponse.source} | Code: ${errorResponse.code}`, error);

    return NextResponse.json(
      { success: false, error: errorResponse },
      { status: 400 }
    )
  }
}

