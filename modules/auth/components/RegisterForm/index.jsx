 

'use client'

import { useState } from 'react'
import { useAuth } from '@/modules/auth/hooks/authHooks'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Title } from '@/components/ui/Title'
import { Paragraph } from '@/components/ui/Paragraph'
import { FiMail, FiLock, FiEye, FiEyeOff, FiUser, FiArrowRight, FiPhone, FiAlertCircle } from 'react-icons/fi'
import Link from 'next/link'

import { formatPhone, validatePasswordStrength } from '@/utils/formatters' 
import { Requirement } from '@/modules/auth/components/Requirement'

export function RegisterForm() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [localError, setLocalError] = useState('')

  const { register, isLoading, error } = useAuth()

  // Validação em tempo real
  const passRules = validatePasswordStrength(password)

  const traduzirErro = (mensagem) => {
    if (!mensagem) return ''
    if (mensagem.includes('User already registered') || mensagem.includes('already exists')) {
      return 'Este e-mail já está em uso.'
    }
    if (mensagem.includes('Password should be at least')) {
      return 'A senha deve ter no mínimo 8 caracteres.'
    }
    return mensagem
  }

  const handlePhoneChange = (e) => {
    setPhone(formatPhone(e.target.value))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalError('')

    if (!termsAccepted) {
      setLocalError('Você precisa aceitar os Termos e Condições.')
      return
    }

    if (password !== confirmPassword) {
      setLocalError('As senhas não coincidem.')
      return
    }

    const result = await register({ email, password, name, phone, termsAccepted })
    if (result?.success) {
      window.location.href = '/login'
    }
  }

  const displayError = localError || (error ? traduzirErro(error) : '')

  return (
    <div className="w-full    animate-in fade-in duration-200">
      
      {/* Cabeçalho do Formulário */}
      <div className="space-y-1 text-left">
        <Title H={2} text="Criar Nova Conta" className="text-xl font-black text-gray-500 tracking-tight" />
                <Paragraph text="Preencha os dados abaixo para cadastrar sua empresa no Marmix." className="text-xs text-gray-500 font-medium" />
      </div>

      {/* Alerta de Erro Padronizado */}
      {displayError && (
        <div className="flex items-center gap-2 p-2.5 bg-rose-50 border border-rose-100 rounded-xl text-xs font-bold text-rose-700 animate-in fade-in duration-150">
          <FiAlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{displayError}</span>
        </div>
      )}

      {/* Formulário Principal */}
      <form onSubmit={handleSubmit} className="space-y-2  pt-0.5">
        
        <Input
          label="Nome Completo"
          type="text"
          placeholder="João da Silva"
          value={name}
          onChange={(e) => setName(e.target.value)}
          leftIcon={FiUser}
          required
        />

        <Input
          label="WhatsApp / Telefone"
          type="tel"
          placeholder="(00) 00000-0000"
          value={phone}
          onChange={handlePhoneChange}
          leftIcon={FiPhone}
          required
        />

        <Input
          label="E-mail Corporativo"
          type="email"
          placeholder="seu@empresa.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={FiMail}
          required
        />

        <div>
          <Input
            label="Criar Senha"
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
          label="Confirmar Senha"
          type={showPassword ? 'text' : 'password'}
          placeholder="••••••••"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          leftIcon={FiLock}
          required
        />

        {/* Aceite de Termos */}
        <div className="flex items-start gap-2 text-[11px] font-semibold text-gray-600 pt-1">
          <input
            type="checkbox"
            id="terms"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className="mt-0.5 w-3.5 h-3.5 rounded border-gray-300 text-[#0052cc] focus:ring-[#0052cc] cursor-pointer"
            required
          />
          <label htmlFor="terms" className="cursor-pointer select-none leading-relaxed">
            Eu concordo com os{' '}
            <Link href="/termos" className="text-[#0052cc] font-bold hover:underline">Termos de Serviço</Link>{' '}
            e a{' '}
            <Link href="/privacidade" className="text-[#0052cc] font-bold hover:underline">Política de Privacidade</Link>.
          </label>
        </div>

        {/* Botão de Envio */}
        <Button
          type="submit"
          variant="gradient"
          isLoading={isLoading}
          rightIcon={FiArrowRight} 
          className="w-full! py-2.5 px-4 text-xs font-bold tracking-wider rounded-xl shadow-xs cursor-pointer mt-1"
        >
          {isLoading ? 'Criando conta...' : 'Criar Conta'}
        </Button>
      </form>

      {/* Link de Retorno para o Login */}
      <div className="text-center pt-2 border-t border-gray-100">
        <Paragraph
          text={
            <span>
                      Já possui uma conta no Marmix?{' '}
              <Link href="/login" className="text-[#0052cc] font-bold hover:underline">
                Fazer Login
              </Link>
            </span>
          }
          className="text-xs text-gray-500 font-medium"
        />
      </div>

    </div>
  )
}

