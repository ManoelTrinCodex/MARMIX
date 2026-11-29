 
'use client'

import { RegisterForm } from '@/modules/auth/components/RegisterForm'
import { AuthLayout } from '@/modules/auth/components/AuthLayout' // Importe o componente que criamos

export default function RegisterPage() {
  return (
    <AuthLayout
      badgeText="Comece Agora"
      titlePrefix="JUNTE-SE AO"
      description="Junte-se a centenas de empresas do polo gesseiro que já otimizaram sua gestão industrial e logística. Comece a transformar o seu negócio hoje mesmo."
    >
      {/* Todo o conteúdo que fica do lado branco da tela vai aqui dentro */}
      <div className="mb-4 md:mb-6">
        <h2 className="text-2xl md:text-3xl font-black text-gray-900 mb-1">Cadastre-se</h2>
        <p className="text-[0.8rem] text-gray-500 font-medium">
          Preencha seus dados para criar sua conta.
        </p>
      </div>

      <RegisterForm />
    </AuthLayout>
  )
}
