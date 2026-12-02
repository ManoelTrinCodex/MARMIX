import { createClient } from '@/libs/supabase/server'
import { AppError } from '@/libs/errors/AppError'

export async function requireProductAdmin() {
  const supabase = await createClient()
  const { data: authData, error: authError } = await supabase.auth.getUser()
  const user = authData?.user

  if (authError || !user) {
    throw new AppError(
      'Sua sessão expirou. Entre novamente para continuar.',
      'AUTH_REQUIRED',
      'api:marmitex',
      null,
      401
    )
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, admin_id, role')
    .eq('id', user.id)
    .maybeSingle()

  if (profileError) {
    throw new AppError(
      'Não foi possível validar o perfil do usuário.',
      'PROFILE_LOOKUP_ERROR',
      'api:marmitex',
      profileError
    )
  }

  if (!profile) {
    throw new AppError(
      'O perfil do usuário não foi encontrado.',
      'PROFILE_NOT_FOUND',
      'api:marmitex',
      null,
      403
    )
  }

  const adminId = profile.admin_id || profile.id
  if (profile.role !== 'admin' || adminId !== profile.id) {
    throw new AppError(
      'Somente o administrador raiz pode gerenciar o cardápio.',
      'MARMITEX_ADMIN_REQUIRED',
      'api:marmitex',
      null,
      403
    )
  }

  return { supabase, user, adminId }
}
