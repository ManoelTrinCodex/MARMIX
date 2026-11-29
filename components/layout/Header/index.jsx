'use client'

import { FiBell, FiMenu } from 'react-icons/fi'
import { useAuthStore } from '@/modules/auth/store/useAuthStore' 
import { useAuth } from '@/modules/auth/hooks/authHooks'
import { useRouter } from 'next/navigation'
import { UserProfileDropdown } from '@/modules/auth/components/UserProfileDropdown'
import toast from 'react-hot-toast'
import { useState } from 'react'

export function Header({ toggleSidebar }) {
  const { user } = useAuthStore()
  const { logoutUser, registerBiometricKey} = useAuth()
  const router = useRouter()
  const [isRegistering, setIsRegistering] = useState(false)
  const [hasPasskey, setHasPasskey] = useState(() => {
      return typeof window !== 'undefined' && localStorage.getItem('marmix_has_passkey') === 'true'
  })

  const handleLogout = async () => {
    try {
      await logoutUser()
    } finally {
      router.refresh()
      window.location.href = "/login"
    }
  }

  const handleRegisterBiometrics = async () => {
    setIsRegistering(true)
    try {
      const result = await registerBiometricKey()
      if (result.success) {
        localStorage.setItem('marmix_has_passkey', 'true')
        setHasPasskey(true)
        toast.success('Biometria cadastrada com sucesso!', { duration: 4000 })
      }
    } catch (err) {
      console.error('Erro ao cadastrar biometria:', err)
      toast.error('Erro ao cadastrar biometria. Tente novamente.', { duration: 4000 })
    } finally {
      setIsRegistering(false)
    }
  }

  return (
    <header className="h-15 bg-white/80 backdrop-blur-2xl border-b border-gray-100 flex items-center justify-between px-4 lg:px-8 z-30 sticky top-0 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
      
      {/* Ferramentas à Direita */}
      <div className="flex items-center gap-3 ml-auto">
        
        {/* Botão de Notificações */}
        <button 
          className="cursor-pointer relative p-2.5 text-gray-500 hover:text-[#e87731] transition-colors rounded-xl hover:bg-[#f4f7f9]" 
          title="Notificações"
        >
          <FiBell className="w-5 h-5" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-[#c43a41] rounded-full border border-white shadow-sm"></span>
        </button>

        <div className="w-[1px] h-6 bg-gray-200 mx-1"></div>

        {/* Dropdown do Perfil do Usuário */}
        <UserProfileDropdown 
          user={user}
          hasPasskey={hasPasskey}
          isRegistering={isRegistering}
          onRegisterBiometrics={handleRegisterBiometrics}
          onLogout={handleLogout}
        />

      </div>
    </header>
  )
}

