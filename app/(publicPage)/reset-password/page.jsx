 

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ResetPasswordForm } from '@/modules/auth/components/ResetPasswordForm'
import { Button } from '@/components/ui/Button'
import { createClient } from '@/libs/supabase/client'
import { FiShieldOff, FiArrowLeft, FiClock, FiRefreshCw } from 'react-icons/fi'
import Link from 'next/link'
import { PageLoader } from '@/components/ui/Loadings/PageLoader' // <-- Importado aqui

// Variável global fora do componente para garantir que rode apenas 1 vez real
let isProcessingCode = false

export default function ResetPasswordPage() {

  const [loading, setLoading] = useState(true)

  const [isValidToken, setIsValidToken] = useState(null)
  const [countdown, setCountdown] = useState(20)
  const router = useRouter()

  useEffect(() => {
    const validateAndExchangeCode = async () => {
      const supabase = createClient()
      const searchParams = new URLSearchParams(window.location.search)
      const code = searchParams.get('code')

      if (!code) {
        const { data: { session } } = await supabase.auth.getSession()
        setIsValidToken(!!session)
        return
      }

      if (isProcessingCode) return
      isProcessingCode = true

      try {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

        if (exchangeError) {
          const { data: { session } } = await supabase.auth.getSession()
          if (session) {
            setIsValidToken(true)
            window.history.replaceState(null, '', window.location.pathname)
          } else {
            setIsValidToken(false)
          }
        } else {
          setIsValidToken(true)
          window.history.replaceState(null, '', window.location.pathname)
        }
      } catch (error) {
        setIsValidToken(false)
      } finally {
        isProcessingCode = false
      }
    }

    validateAndExchangeCode()
  }, [])

  // Timer de 20 segundos para link inválido/expirado
  useEffect(() => {
    let timer
    if (isValidToken === false && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1)
      }, 1000)
    } else if (isValidToken === false && countdown === 0) {
      router.push('/login')
      if (typeof window !== 'undefined') window.close()
    }
    return () => clearInterval(timer)
  }, [isValidToken, countdown, router])



  useEffect(() => {
    setTimeout(() => setLoading(false), 2000)
  }, [])

  if (loading) return <PageLoader />

  // Substituído pelo componente PageLoader padronizado
  if (isValidToken === null) {
    return <PageLoader />
  }

  if (isValidToken === false) {
    return (
      <div className="min-h-screen bg-[#dbeafe] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-xl border border-blue-50 text-center space-y-6 animate-fade-in">
          <div className="mx-auto w-16 h-16 bg-blue-50 text-[#0052cc] rounded-2xl flex items-center justify-center border border-blue-100 shadow-inner">
            <FiShieldOff className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">Link Inválido ou Expirado</h1>
            <p className="text-xs font-semibold text-gray-500 leading-relaxed px-2">
              O token de segurança deste link expirou ou já foi utilizado. Para sua proteção, solicite um novo e-mail.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50/80 border border-blue-100 rounded-full text-xs font-bold text-gray-700">
            <FiClock className="w-4 h-4 text-[#0052cc] animate-pulse" />
            <span>Redirecionando em</span>
            <span className="bg-[#173d7a] text-white px-2 py-0.5 rounded-md text-[0.75rem] font-black">{countdown}s</span>
          </div>
          <div className="space-y-3 pt-2">
            <Link href="/forgot-password" className="block w-full">
              <Button leftIcon={FiRefreshCw} variant="gradient" className="w-full bg-[#173d7a] hover:bg-[#112a57] py-3 text-xs font-bold tracking-wider rounded-xl transition-all shadow-md hover:shadow-lg">
                Solicitar Novo Link
              </Button>
            </Link>
            <Link href="/login" className="inline-flex items-center justify-center gap-2 text-xs font-bold text-[#0052cc] hover:underline pt-2 transition-colors">
              <FiArrowLeft className="w-4 h-4" />
              Voltar para o Login
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#dbeafe] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-xl border border-blue-50">
        <ResetPasswordForm />
      </div>
    </div>
  )
}

