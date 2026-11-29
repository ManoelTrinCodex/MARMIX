 

// 1. Importa o client de SERVER para as funções de API/Servidor
import { createClient as createServerClient } from '@/libs/supabase/server'
import { AppError } from '@/libs/errors/AppError' // <-- IMPORTANTE: Nossa fábrica de erros

export async function syncProfileForUser(user, initialRole, termsAccepted = false) {
  if (!user?.id) {
    throw new AppError(
      'O Supabase Auth não retornou o ID do usuário para criar o perfil.',
      'SUPABASE_PROFILE_USER_MISSING',
      'repo:auth:syncProfile'
    )
  }

  if (!['admin', 'user'].includes(initialRole)) {
    throw new AppError(
      'O papel inicial do perfil não é permitido.',
      'SUPABASE_PROFILE_ROLE_INVALID',
      'repo:auth:syncProfile'
    )
  }

  if (typeof termsAccepted !== 'boolean') {
    throw new AppError(
      'O aceite dos termos precisa ser um valor booleano validado pelo servidor.',
      'SUPABASE_PROFILE_TERMS_INVALID',
      'repo:auth:syncProfile'
    )
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new AppError(
      'A variável SUPABASE_SERVICE_ROLE_KEY não está configurada no servidor.',
      'SUPABASE_SERVICE_ROLE_KEY_MISSING',
      'repo:auth:syncProfile'
    )
  }

  const { supabaseAdmin } = await import('@/libs/supabase/admin')
  const { error } = await supabaseAdmin.rpc('sync_profile_for_user', {
    p_user_id: user.id,
    p_email: user.email ?? null,
    p_raw_meta: user.user_metadata || {},
    p_initial_role: initialRole,
    p_terms_accepted: termsAccepted,
  })

  if (error) {
    throw new AppError(
      error.message || 'Não foi possível salvar o perfil do usuário.',
      'SUPABASE_PROFILE_SYNC_ERROR',
      'repo:auth:syncProfile',
      error
    )
  }
}

export async function authenticateUser(email, password) {
  const supabase = await createServerClient()

  // 1. Faz o login no Auth do Supabase
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (authError) {
    // Erro estruturado apontando que falhou no login do repositório
    throw new AppError(authError.message, 'SUPABASE_LOGIN_ERROR', 'repo:auth:login', authError)
  }

  await syncProfileForUser(authData.user, 'admin', false)

  // 2. Busca os dados complementares na tabela 'profiles'
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authData.user.id)
    .single()

  if (profileError) {
    throw new AppError(
      profileError.message || 'Não foi possível carregar o perfil do usuário.',
      'SUPABASE_PROFILE_FETCH_ERROR',
      'repo:auth:profile',
      profileError
    )
  }

  return {
    user: profileData,
    session: authData.session
  }
}

export async function registerUser({ email, password, name, phone, termsAccepted }) {
  const supabase = await createServerClient()

  const { data, error } = await supabase.auth.signUp({
    email, 
    password,
    options: { 
      data: { 
        full_name: name, 
        phone, 
        terms_accepted: termsAccepted,
      } 
    },
  })

  if (error) {
    // Flag source: 'repo:auth:register' (O quarto parâmetro passa o erro original inteiro pro log)
    throw new AppError(error.message, 'SUPABASE_SIGNUP_ERROR', 'repo:auth:register', error)
  }

  // ⚠️ CAPTURA O "FALSO SUCESSO" DO SUPABASE
  if (data?.user && data.user.identities && data.user.identities.length === 0) {
    throw new AppError('Este e-mail já está em uso.', 'EMAIL_ALREADY_EXISTS', 'repo:auth:register', null, 409)
  }

  await syncProfileForUser(data?.user, 'admin', termsAccepted)

  return data
}

export async function sendPasswordResetEmail(email) {
  const supabase = await createServerClient()

  // O redirectTo aponta para a tela onde o usuário irá digitar a nova senha
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/reset-password`,
  })

  if (error) {
    throw new AppError(error.message, 'SUPABASE_RESET_PASSWORD_ERROR', 'repo:auth:forgotPassword', error)
  }

  return data
}

export async function updateUserPassword(newPassword) {
  const supabase = await createServerClient()
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword
  })

  if (error) {
    throw new AppError(error.message, 'SUPABASE_UPDATE_PASSWORD_ERROR', 'repo:auth:updatePassword', error)
  }
  
  return data
}

export async function signOutUser(supabaseServerClient) {
  const { error } = await supabaseServerClient.auth.signOut()
  
  if (error) {
    throw new AppError(error.message, 'SUPABASE_SIGNOUT_ERROR', 'repo:auth:logout', error)
  }
  
  return true
}

