import { createClient } from '@/libs/supabase/client'

export async function signInWithGoogle() {
  const supabase = createClient()

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/api/auth/callback`,
      queryParams: {
        // Isso força o Google a sempre mostrar a tela de escolher a conta
        prompt: 'select_account', 
      }
    },
  })

  if (error) {
    throw new Error(error.message)
  }

  return data
}

