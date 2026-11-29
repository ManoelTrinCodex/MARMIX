 

import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { syncProfileForUser } from '@/modules/auth/repository/authRepository'

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const isGoogleFlow = searchParams.get('flow') === 'google'
  const next = searchParams.get('next') ?? '/dashboard'

  if (code) {
    const cookieStore = await cookies()
    const googleTermsAccepted =
      isGoogleFlow && cookieStore.get('google_terms_accepted')?.value === 'true'

    cookieStore.set('google_terms_accepted', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/auth/callback',
      maxAge: 0,
    })

    if (isGoogleFlow && !googleTermsAccepted) {
      return NextResponse.redirect(`${origin}/login?error=terms_required`)
    }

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
              // Ignorado se chamado em contexto somente leitura
            }
          },
        },
      }
    )

    // Troca o código pela sessão
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      try {
        await syncProfileForUser(data?.user, 'admin', googleTermsAccepted)
      } catch (profileError) {
        console.error(
          '🔴 [API ERROR] Não foi possível sincronizar o perfil após OAuth.',
          profileError
        )

        const { error: signOutError } = await supabase.auth.signOut()
        if (signOutError) {
          console.error('🔴 [API ERROR] Não foi possível encerrar a sessão OAuth.', signOutError)
        }

        return NextResponse.redirect(`${origin}/login?error=profile_sync_failed`)
      }

      return NextResponse.redirect(`${origin}${next}`)
    } else {
      const errorResponse = {
        message: error.message,
        code: 'SUPABASE_OAUTH_EXCHANGE_ERROR',
        source: 'api:auth:callback'
      }
      
      console.error(`🔴 [API ERROR] Origem: ${errorResponse.source} | Code: ${errorResponse.code}`, error);
    }
  } else {
    console.error(`🔴 [API ERROR] Origem: api:auth:callback | Code: MISSING_AUTH_CODE | O Google não enviou o parâmetro 'code'.`);
  }

  return NextResponse.redirect(`${origin}/login?error=Could_not_authenticate_with_Google`)
}

