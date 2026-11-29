

import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

export async function proxy(request) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Validação criptográfica da sessão no servidor
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const url = request.nextUrl.clone()
  const pathname = url.pathname

  // 1. ROTAS PÚBLICAS / AUTENTICAÇÃO (Declaramos apenas o que é liberado)
  const PUBLIC_AUTH_ROUTES = [
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password'
  ]

  const isAuthRoute = PUBLIC_AUTH_ROUTES.some((route) => pathname.startsWith(route))
  
  // PROTEÇÃO AUTOMÁTICA: Qualquer rota que NÃO for de auth e NÃO for a raiz '/' é considerada PROTEGIDA
  const isProtectedRoute = !isAuthRoute && pathname !== '/'

  // ----------------------------------------------------
  // 2. FLUXO DE RECUPERAÇÃO DE SENHA (RECOVERY)
  // ----------------------------------------------------
  const amr = user?.app_metadata?.amr || []
  const isRecovery = amr.some((m) => m.method === 'recovery')

  if (user && isRecovery) {
    if (!pathname.startsWith('/reset-password')) {
      url.pathname = '/reset-password'
      return NextResponse.redirect(url)
    }
    return supabaseResponse
  }

  // ----------------------------------------------------
  // 3. REDIRECIONAMENTOS DE ACESSO
  // ----------------------------------------------------

  // Se NÃO está logado e tenta acessar qualquer rota protegida -> Vai para /login
  if (!user && isProtectedRoute) {
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Se ESTÁ logado e tenta acessar telas de login/registro -> Vai para /dashboard
  if (user && isAuthRoute) {
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  // Tratamento da rota raiz '/'
  if (pathname === '/') {
    url.pathname = user ? '/dashboard' : '/login'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Ignora arquivos estáticos, imagens, favicons e rotas de API.
     * Todas as outras rotas passam pelo Middleware.
     */
    '/((?!_next/static|_next/image|favicon.ico|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

