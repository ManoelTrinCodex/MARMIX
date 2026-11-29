 

'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/modules/auth/hooks/authHooks'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Title } from '@/components/ui/Title'
import { Paragraph } from '@/components/ui/Paragraph'
import { FiMail, FiArrowRight, FiArrowLeft, FiAlertCircle, FiCheckCircle } from 'react-icons/fi'
import Link from 'next/link'

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [countdown, setCountdown] = useState(0)

  const { resetPassword, isLoading, error } = useAuth()

  // Controla o temporizador de 60 segundos
  useEffect(() => {
    let timer
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1)
      }, 1000)
    }
    return () => clearInterval(timer)
  }, [countdown])

  // Tradução amigável das mensagens de erro
  const traduzirErro = (mensagem) => {
    if (!mensagem) return ''
    if (mensagem.includes('Muitas solicitações') || mensagem.includes('Too many requests')) {
      return 'Muitas tentativas. Aguarde um momento antes de tentar novamente.'
    }
    if (mensagem.includes('User not found')) return 'E-mail não encontrado em nossa base.'
    return mensagem || 'Erro ao processar solicitação.'
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const result = await resetPassword(email)

    if (result?.success) {
      setIsSubmitted(true)
      setCountdown(60) // Ativa a contagem regressiva de 1 minuto
    }
  }

  return (
    <div className="w-full space-y-4 animate-in fade-in duration-200">
      
      {/* Cabeçalho do Formulário */}
      <div className="space-y-1 text-left">
        <Title H={2} text="Recuperar Senha" className="text-xl font-black text-gray-500 tracking-tight" />
        <Paragraph text="Digite seu e-mail cadastrado para receber as instruções de redefinição." className="text-xs text-gray-500 font-medium" />
      </div>

      {/* Alerta de Erro Traduzido */}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs font-bold text-rose-700 animate-in fade-in duration-150">
          <FiAlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{traduzirErro(error)}</span>
        </div>
      )}

      {/* Alerta de Sucesso */}
      {isSubmitted && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs font-bold text-emerald-700 animate-in fade-in duration-150">
          <FiCheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>E-mail enviado! Verifique sua caixa de entrada.</span>
        </div>
      )}

      {/* Formulário Principal */}
      <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
        <Input
          label="E-mail Corporativo"
          type="email"
          placeholder="seu@empresa.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={FiMail}
          required
        />

        {/* Botão com bloqueio dinâmico de 1 minuto */}
        <Button
          type="submit"
          variant="gradient"
          isLoading={isLoading}
          disabled={countdown > 0 || isLoading}
          rightIcon={FiArrowRight}
          className="w-full! py-2.5 px-4 text-xs font-bold tracking-wider rounded-xl shadow-xs cursor-pointer"
        >
          {countdown > 0
            ? `Reenviar em ${countdown}s`
            : isSubmitted
            ? 'Reenviar E-mail'
            : 'Enviar Instruções'}
        </Button>
      </form>

      {/* Link de retorno para o Login */}
      <div className="text-center pt-2 border-t border-gray-100">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0052cc] hover:underline transition-all"
        >
          <FiArrowLeft className="w-3.5 h-3.5" />
          Voltar para o Login
        </Link>
      </div>
    </div>
  )
}

