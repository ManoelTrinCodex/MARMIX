import { ForgotPasswordForm } from '@/modules/auth/components/ForgotPasswordForm'
import { AuthLayout } from '@/modules/auth/components/AuthLayout' // Importe o seu layout padrão

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      badgeText="Segurança de Acesso"
      titlePrefix="RECUPERAÇÃO DE SENHA"
      title="SENHA"
      description="Não se preocupe! Insira o e-mail cadastrado na sua conta e enviaremos as instruções necessárias para você redefinir sua senha com segurança."
    >
      {/* Conteúdo dinâmico da direita */}
      <div className="mb-6 md:mb-8">
        <h2 className="text-2xl md:text-3xl font-black text-gray-900 mb-1">Redefinir senha</h2>
        <p className="text-[0.8rem] text-gray-500 font-medium">
          Digite seu e-mail para receber o link de recuperação.
        </p>
      </div>

      <ForgotPasswordForm />
    </AuthLayout>
  )
}
