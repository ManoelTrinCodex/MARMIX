 
'use client'

import { useState, useEffect } from 'react'
import { LoginForm } from '@/modules/auth/components/LoginForm'
import { PageLoader } from '@/components/ui/Loadings/PageLoader'
import { AuthLayout } from '@/modules/auth/components/AuthLayout' // Ajuste o caminho conforme criou

export default function LoginPage() {
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setTimeout(() => setLoading(false), 2000)
  }, [])

  if (loading) return <PageLoader />

  return (
    <AuthLayout>
      <div className="mb-6 md:mb-8">
        <h2 className="text-2xl md:text-3xl font-black text-gray-900 mb-1">Entrar</h2>
        <p className="text-[0.8rem] text-gray-500 font-medium">
          Insira suas credenciais para acessar o seu painel.
        </p>
      </div>

      <LoginForm />
    </AuthLayout>
  )
}

