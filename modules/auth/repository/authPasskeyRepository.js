import { createClient } from '@/libs/supabase/client'



 // 1. Registra uma nova chave de passkey no dispositivo
export const registerPasskeyRepository = async () => {
  if (typeof window === "undefined") return null

  if (!window.PublicKeyCredential) {
    throw new Error("Seu navegador ou dispositivo não suporta biometria/Passkeys.")
  }

  const supabase = createClient()
  const { data, error } = await supabase.auth.registerPasskey()

  if (error) {
    throw error
  }
  return data
}



// 2. Realiza o login utilizando a passkey salva
export const signInWithPasskeyRepository = async () => {
  if (typeof window === "undefined") return null

  const supabase = createClient()
  const { data, error } = await supabase.auth.signInWithPasskey({
    options: {
      shouldCreateSession: true,
      discoverable: 'preferred',
      // Obriga o sistema a abrir o prompt nativo de biometria do celular/PC
      userVerification: 'required'
    }
  })

  if (error) throw error
  return data
}



// 3. Lista e deleta chaves passkeys antigas para evitar conflitos
export const deleteExistingPasskeysRepository = async () => {
  if (typeof window === "undefined") return

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    console.warn("Nenhum usuário logado. Pulando remoção de chaves antigas.")
    return
  }

  const { data: credentials, error: listError } = await supabase.auth.passkey.list()
  
  if (listError) {
    console.error("Erro ao listar chaves antigas:", listError?.message || listError)
    return 
  }

  if (credentials && credentials.length > 0) {
    for (const cred of credentials) {
      await supabase.auth.passkey.delete({ passkeyId: cred.id })
    }
  }
}

