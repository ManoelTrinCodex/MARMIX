

import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { signOutUser } from '@/modules/auth/repository/authRepository'
import { AppError } from '@/libs/errors/AppError' // <-- Nossa fábrica de erros

export async function POST(request) {
  try {
    // CORREÇÃO: No Next.js 15/16, cookies() precisa de 'await'
    const cookieStore = await cookies()
    
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch (error) {
              // Ignorado se disparado em contexto onde não pode definir cookies
            }
          },
        },
      }
    )

    // Chama o Repository para encerrar a sessão no Supabase
    await signOutUser(supabase)

    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    // ⚠️ PADRÃO DE CAPTURA DE ERRO DA API
    const isAppError = error instanceof AppError || error.name === 'AppError';
    
    const errorResponse = {
      message: isAppError ? error.message : 'Erro interno ao deslogar.',
      code: isAppError ? error.code : 'INTERNAL_SERVER_ERROR',
      source: isAppError ? error.source : 'api:auth:logout', // <-- Flag da rota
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

