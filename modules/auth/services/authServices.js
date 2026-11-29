 


import { AppError } from '@/libs/errors/AppError'
import { 
  registerPasskeyRepository, 
  signInWithPasskeyRepository, 
  deleteExistingPasskeysRepository 
} from '../repository/authPasskeyRepository'

export async function loginService(credentials) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  })

  const data = await response.json()

  if (!response.ok) {
    const err = data.error || {};
    throw new AppError(
      err.message || 'Erro ao realizar login',
      err.code || 'API_FETCH_ERROR',
      err.source || 'service:auth:login',
      err.details
    )
  }

  return data
}

export async function registerService(credentials) {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  })

  const data = await response.json()

  if (!response.ok) {
    const err = data.error || {};
    throw new AppError(
      err.message || 'Erro de comunicação com o servidor',
      err.code || 'API_FETCH_ERROR',
      err.source || 'service:auth:register',
      err.details
    )
  }

  return data
}

export async function forgotPasswordService(emailData) {
  const response = await fetch('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(emailData),
  })

  const data = await response.json()

  if (!response.ok) {
    const err = data.error || {};
    throw new AppError(
      err.message || 'Erro ao enviar e-mail de recuperação.',
      err.code || 'API_FETCH_ERROR',
      err.source || 'service:auth:forgotPassword',
      err.details
    )
  }

  return data
}

export async function updatePasswordService(passwordData) {
  const response = await fetch('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(passwordData),
  })

  const data = await response.json()
  
  if (!response.ok) {
    const err = data.error || {};
    throw new AppError(
      err.message || 'Erro ao atualizar a senha.',
      err.code || 'API_FETCH_ERROR',
      err.source || 'service:auth:updatePassword',
      err.details
    )
  }
  
  return data
}

export async function logoutService() {
  const response = await fetch('/api/auth/logout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })

  const data = await response.json()

  if (!response.ok) {
    const err = data.error || {};
    throw new AppError(
      err.message || 'Erro ao sair do sistema.',
      err.code || 'API_FETCH_ERROR',
      err.source || 'service:auth:logout',
      err.details
    )
  }

  return data
}

// Serviço de Login Biométrico
export async function loginWithPasskeyService() {
  try {
    const data = await signInWithPasskeyRepository()
    return data
  } catch (error) {
    // Se vier do repositório já como AppError, repassa. Se não, cria um novo.
    throw new AppError(
      error.message || 'Erro ao autenticar com biometria.',
      error.code || 'BIO_AUTH_ERROR',
      error.source || 'service:auth:loginWithBiometrics',
      error.details || error
    )
  }
}

// Serviço para Limpar chaves antigas e cadastrar uma nova (Reset & Register)
export async function resetAndRegisterPasskeyService() {
  try {
    try {
      await deleteExistingPasskeysRepository()
    } catch (cleanError) {
      console.warn("Remoção de chaves antigas ignorada:", cleanError?.message || cleanError)
    }

    const data = await registerPasskeyRepository()
    return data
  } catch (error) {
    throw new AppError(
      error.message || 'Erro ao registrar biometria.',
      error.code || 'BIO_REGISTER_ERROR',
      error.source || 'service:auth:registerBiometricKey',
      error.details || error
    )
  }
}



// Adicione ao seu authServices.js existente:

export async function googleLoginService(termsAccepted) {
  const response = await fetch('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ termsAccepted }),
  })

  const data = await response.json()

  if (!response.ok) {
    const err = data.error || {};
    throw new AppError(
      err.message || 'Erro ao iniciar login com Google.',
      err.code || 'API_FETCH_ERROR',
      err.source || 'service:auth:googleLogin',
      err.details
    )
  }

  // Redireciona o navegador para a URL oficial do Google OAuth
  if (data?.url) {
    window.location.href = data.url
  }

  return data
}

