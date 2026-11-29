 

'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/modules/auth/hooks/authHooks'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Title } from '@/components/ui/Title'
import { Paragraph } from '@/components/ui/Paragraph'
import { FiMail, FiLock, FiEye, FiEyeOff, FiArrowRight } from 'react-icons/fi'
import { FcGoogle } from 'react-icons/fc'
import { MdFingerprint } from 'react-icons/md' 
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'

export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isBioLoading, setIsBioLoading] = useState(false)
  const [googleTermsAccepted, setGoogleTermsAccepted] = useState(false)
  
  // Estado para controlar se o botão de biometria deve aparecer
  const [hasPasskey, setHasPasskey] = useState(false)
 
  const { login, loginWithGoogle, loginWithBiometrics, isLoading, error } = useAuth()
  const router = useRouter()

  // Checa no navegador se o usuário já cadastrou biometria neste dispositivo
  useEffect(() => {
    const biometricRegistered = localStorage.getItem('marmix_has_passkey')
    if (biometricRegistered === 'true') {
      setHasPasskey(true)
    }
  }, [])

  const traduzirErro = (mensagem) => {
    if (!mensagem) return ''
    if (mensagem.includes('Muitas tentativas') || mensagem.includes('Too many requests')) {
      return 'Muitas tentativas de login. Tente novamente mais tarde.'
    }
    if (mensagem.includes('Invalid login credentials')) return 'E-mail ou senha incorretos.'
    if (mensagem.includes('Email not confirmed')) return 'Por favor, confirme seu e-mail antes de entrar.'
    if (mensagem.includes('User not found')) return 'Usuário não encontrado.'
    return mensagem || 'E-mail ou senha incorretos.'
  }

  // Dispara o toast sempre que o hook de autenticação retornar um erro
  useEffect(() => {
    if (error) {
      toast.error(traduzirErro(error), { duration: 5000 })
    }
  }, [error])

  useEffect(() => {
    const callbackError = new URLSearchParams(window.location.search).get('error')
    if (callbackError === 'terms_required') {
      toast.error('Aceite os Termos e a Política de Privacidade para criar sua conta ou registrar seu aceite.')
    } else if (callbackError === 'profile_sync_failed') {
      toast.error('Não foi possível salvar seu perfil. Tente novamente.')
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const result = await login({ email, password })
    if (result.success) {
      router.push('/dashboard')
    }
  }

  const onBiometricLogin = async () => {
    setIsBioLoading(true)
    try {
      const result = await loginWithBiometrics()
      if (result.success) {
        router.push('/dashboard')
        router.refresh()
      }
    } finally {
      setIsBioLoading(false)
    }
  }

  const onGoogleLogin = () => {
    if (!googleTermsAccepted) {
      toast.error('Você precisa aceitar os Termos e a Política de Privacidade para continuar com Google.')
      return
    }

    loginWithGoogle(true)
  }

  return (
    <div className="w-full space-y-4 animate-in fade-in duration-200">
      
      {/* Cabeçalho do Formulário */}
      <div className="space-y-1 text-left">
        <Title H={2} text="Acesse sua Conta" className="text-xl font-black text-gray-500 tracking-tight" />
        <Paragraph text="Informe seu e-mail e senha para continuar no sistema." className="text-xs text-gray-500 font-medium" />
      </div>

      {/* Formulário Principal */}
      <form onSubmit={handleSubmit} className="space-y-3 pt-1">
        <Input
          label="E-mail"
          type="email"
          placeholder="seu@empresa.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={FiMail}
          required
        />

        <Input
          label="Senha"
          type={showPassword ? 'text' : 'password'}
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          leftIcon={FiLock}
          rightIcon={showPassword ? FiEyeOff : FiEye}
          onRightIconClick={() => setShowPassword(!showPassword)}
          required
        />

        <div className="flex items-center justify-end text-xs font-semibold pt-0.5">
          <Link href="/forgot-password" className="text-[#0052cc] hover:underline font-bold">
            Esqueceu a senha?
          </Link>
        </div>

        <Button
          type="submit"
          variant="gradient"
          isLoading={isLoading}
          rightIcon={FiArrowRight} 
          className="w-full! py-2.5 px-4 text-xs font-bold tracking-wider rounded-xl shadow-xs cursor-pointer mt-1"
        >
          {isLoading ? 'Entrando...' : 'Entrar na Conta'}
        </Button>
      </form>

      {/* Divisor "OU" */}
      <div className="relative flex py-1 items-center">
        <div className="flex-grow border-t border-gray-200" />
        <span className="flex-shrink mx-3 text-gray-400 text-[10px] uppercase font-black tracking-widest">OU</span>
        <div className="flex-grow border-t border-gray-200" />
      </div>

      <label htmlFor="google-terms" className="flex items-start gap-2 text-[11px] font-semibold text-gray-600 cursor-pointer">
        <input
          id="google-terms"
          type="checkbox"
          checked={googleTermsAccepted}
          onChange={(event) => setGoogleTermsAccepted(event.target.checked)}
          className="mt-0.5 w-3.5 h-3.5 rounded border-gray-300 text-[#0052cc] focus:ring-[#0052cc] cursor-pointer"
        />
        <span className="leading-relaxed">
          Para continuar com Google, aceito os{' '}
          <Link href="/termos" className="text-[#0052cc] font-bold hover:underline">Termos de Serviço</Link>
          {' '}e a{' '}
          <Link href="/privacidade" className="text-[#0052cc] font-bold hover:underline">Política de Privacidade</Link>.
        </span>
      </label>

      {/* Área dos Botões Alternativos */}
      <div className="flex items-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          onClick={onGoogleLogin}
          leftIcon={FcGoogle}
          className="flex-1 py-2.5 px-4 font-bold text-xs text-gray-700 hover:bg-gray-50 rounded-xl border border-gray-200 cursor-pointer"
        >
          Entrar com Google
        </Button>

        {/* Botão de Digital/Passkey */}
        {hasPasskey && (
          <Button
            type="button"
            variant="outline"
            onClick={onBiometricLogin}
            disabled={isBioLoading}
            className="w-11! h-11.5! p-1 flex items-center justify-center rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer"
            title="Acesso com Digital"
          >
            <MdFingerprint 
              className={`w-8 h-8 transition-all duration-300 ${
                isBioLoading 
                  ? 'text-emerald-500 animate-pulse scale-110' 
                  : 'text-gray-600 hover:text-[#0052cc]'
              }`} 
            />
          </Button>
        )}
      </div>

      {/* Link de Cadastro */}
      <div className="text-center pt-2 border-t border-gray-100">
        <Paragraph
          text={
            <span>
              Ainda não tem conta no TRX?{' '}
              <Link href="/register" className="text-[#0052cc] font-bold hover:underline">
                Solicitar Cadastro
              </Link>
            </span>
          }
          className="text-xs text-gray-500 font-medium"
        />
      </div>

    </div>
  )
}
