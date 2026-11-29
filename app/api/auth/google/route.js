 


import { NextResponse } from 'next/server'
import { createClient } from '@/libs/supabase/server'
import { authRateLimiter } from '@/libs/redis/ratelimit'
import { AppError } from '@/libs/errors/AppError'

export async function POST(request) {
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
            source: "api:auth:google" 
          } 
        },
        { 
          status: 429, 
          headers: { "Retry-After": String(reset) } 
        }
      )
    }

    let body = null
    try {
      body = await request.json()
    } catch {
      body = null
    }

    if (body?.termsAccepted !== true) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Aceite os Termos e a Política de Privacidade antes de continuar com Google.',
            code: 'TERMS_NOT_ACCEPTED',
            source: 'api:auth:google',
          },
        },
        { status: 400 }
      )
    }

    // 2. Inicialização do Supabase Server Client
    const supabase = await createClient()
    const origin = request.headers.get('origin') || process.env.NEXT_PUBLIC_SITE_URL

    // O papel inicial é definido no callback, no servidor, e não vem dos dados do navegador.
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${origin}/api/auth/callback?flow=google`,
        queryParams: {
          prompt: 'select_account',
        }
      }
    })

    if (error) {
      throw new AppError(
        error.message || 'Erro ao inicializar comunicação com o Google OAuth.',
        'OAUTH_INIT_ERROR',
        'api:auth:google'
      )
    }

    // 4. Retorno de Sucesso com a URL de redirecionamento oficial do Google
    const response = NextResponse.json(
      { 
        success: true, 
        url: data.url 
      }, 
      { status: 200 }
    )
    response.cookies.set('google_terms_accepted', body.termsAccepted ? 'true' : '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/auth/callback',
      maxAge: body.termsAccepted ? 600 : 0,
    })
    return response

  } catch (error) {
    const isAppError = error instanceof AppError || error?.name === 'AppError';

    const errorResponse = {
      message: isAppError ? error.message : 'Erro interno ao inicializar login social.',
      code: isAppError ? error.code : 'INTERNAL_SERVER_ERROR',
      source: isAppError ? error.source : 'api:auth:google',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }

    console.error(`🔴 [API ERROR] Origem: ${errorResponse.source} | Code: ${errorResponse.code}`, error);

    return NextResponse.json(
      { success: false, error: errorResponse },
      { status: isAppError ? 400 : 500 }
    )
  }
}
