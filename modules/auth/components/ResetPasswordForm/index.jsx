'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/modules/auth/hooks/authHooks'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Title } from '@/components/ui/Title'
import { Paragraph } from '@/components/ui/Paragraph'
import { FiLock, FiEye, FiEyeOff, FiArrowRight, FiUnlock, FiCheckCircle, FiClock, FiAlertCircle } from 'react-icons/fi'
import { useRouter } from 'next/navigation'
import { validatePasswordStrength } from '@/utils/formatters'
import { Requirement } from '@/modules/auth/components/Requirement'

export function ResetPasswordForm() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [localError, setLocalError] = useState('')
  
  // Controle da Tela de Sucesso
  const [isSuccess, setIsSuccess] = useState(false)
  const [countdown, setCountdown] = useState(10)

  const { updatePassword, isLoading, error } = useAuth()
  const router = useRouter()

  const passRules = validatePasswordStrength(password)

  const traduzirErro = (mensagem) => {
    if (!mensagem) return ''
    if (mensagem.includes('New password should be different')) {
      return 'A nova senha deve ser diferente da senha antiga.'
    }
    return mensagem || 'Erro ao atualizar a senha.'
  }

  // Efeito do Temporizador de 10 segundos
  useEffect(() => {
    let timer
    if (isSuccess && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1)
      }, 1000)
    } else if (isSuccess && countdown === 0) {
      router.push('/dashboard')
    }
    return () => clearInterval(timer)
  }, [isSuccess, countdown, router])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalError('')

    if (password !== confirmPassword) {
      setLocalError('As senhas não coincidem.')
      return
    }

    if (!passRules.hasLength || !passRules.hasUpper || !passRules.hasLower || !passRules.hasNumber || !passRules.hasSpecial) {
      setLocalError('A senha não atende a todos os requisitos de segurança.')
      return
    }

    const result = await updatePassword({ password, confirmPassword })
    
    if (result?.success) {
      setIsSuccess(true)
    }
  }

  const displayError = localError || (error ? traduzirErro(error) : '')

  // TELA DE SUCESSO ANIMADA
  if (isSuccess) {
    return (
      <div className="w-full flex flex-col items-center animate-in fade-in zoom-in duration-300 space-y-4 text-center">
        <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center border border-emerald-100 shadow-2xs">
          <FiCheckCircle className="w-8 h-8" />
        </div>

        <div className="space-y-1">
          <Title H={2} text="Senha Atualizada!" className="text-xl font-black text-gray-900 tracking-tight" />
          <Paragraph text="Sua nova senha foi configurada com segurança. Você já pode acessar a plataforma TRX." className="text-xs text-gray-500 font-medium px-2" />
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-semibold text-gray-500">
          <FiClock className="w-4 h-4 text-[#0052cc] animate-pulse" />
          <span>Redirecionando em</span>
          <span className="bg-[#0052cc] text-white px-2 py-0.5 rounded-md font-black">{countdown}s</span>
        </div>

        <Button 
          onClick={() => router.push('/login')} 
          variant="gradient" 
          rightIcon={FiArrowRight} 
          className="w-full! py-2.5 px-4 text-xs font-bold tracking-wider rounded-xl shadow-xs cursor-pointer"
        >
          Ir para o Login Agora
        </Button>
      </div>
    )
  }

  // TELA DO FORMULÁRIO DE NOVA SENHA
  return (
    <div className="w-full space-y-3.5 animate-in fade-in duration-200">
      
      {/* Ícone e Cabeçalho */}
      <div className="space-y-1 text-left">
        <div className="w-10 h-10 bg-blue-50 text-[#0052cc] rounded-xl flex items-center justify-center border border-blue-100 shadow-2xs mb-2">
          <FiUnlock className="w-5 h-5" />
        </div>
        <Title H={2} text="Criar Nova Senha" className="text-xl font-black text-gray-900 tracking-tight" />
        <Paragraph text="Insira e confirme sua nova senha de acesso ao TRX." className="text-xs text-gray-500 font-medium" />
      </div>

      {/* Alerta de Erro Padronizado */}
      {displayError && (
        <div className="flex items-center gap-2 p-2.5 bg-rose-50 border border-rose-100 rounded-xl text-xs font-bold text-rose-700 animate-in fade-in duration-150">
          <FiAlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{displayError}</span>
        </div>
      )}

      {/* Formulário Principal */}
      <form onSubmit={handleSubmit} className="space-y-2.5 pt-0.5">
        <div>
          <Input 
            label="Nova Senha" 
            type={showPassword ? 'text' : 'password'} 
            placeholder="••••••••" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            leftIcon={FiLock} 
            rightIcon={showPassword ? FiEyeOff : FiEye} 
            onRightIconClick={() => setShowPassword(!showPassword)} 
            required 
          />

          {password.length > 0 && (
            <div className="mt-2 bg-gray-50 border border-gray-100 p-2.5 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 gap-x-2 animate-in fade-in duration-150">
              <Requirement met={passRules.hasLength} text="Mín. 8 caracteres" />
              <Requirement met={passRules.hasUpper} text="Letra maiúscula" />
              <Requirement met={passRules.hasLower} text="Letra minúscula" />
              <Requirement met={passRules.hasNumber} text="Um número" />
              <Requirement met={passRules.hasSpecial} text="Símbolo (@, #, etc)" />
            </div>
          )}
        </div>

        <Input 
          label="Confirmar Nova Senha" 
          type={showPassword ? 'text' : 'password'} 
          placeholder="••••••••" 
          value={confirmPassword} 
          onChange={(e) => setConfirmPassword(e.target.value)} 
          leftIcon={FiLock} 
          required 
        />

        <Button 
          type="submit" 
          variant="gradient" 
          isLoading={isLoading} 
          rightIcon={FiArrowRight} 
          className="w-full! py-2.5 px-4 text-xs font-bold tracking-wider rounded-xl shadow-xs cursor-pointer mt-1"
        >
          {isLoading ? 'Atualizando...' : 'Redefinir Senha'}
        </Button>
      </form>

    </div>
  )
}

