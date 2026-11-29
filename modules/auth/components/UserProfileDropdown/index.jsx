 

'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { AppImage } from '@/components/ui/AppImage'
import { MdFingerprint } from 'react-icons/md'
import { FiUser, FiMessageSquare, FiCreditCard, FiHelpCircle, FiLock, FiLogOut } from 'react-icons/fi'

export function UserProfileDropdown({ user, hasPasskey, isRegistering, onRegisterBiometrics, onLogout }) {
  const [isOpen, setIsOpen] = useState(false)
  const [showTooltip, setShowTooltip] = useState(false)
  const dropdownRef = useRef(null)

  const avatarUrl = user?.avatar_url 
  const name = user?.name?.trim().split(' ')[0] || 'Usuário'
  const role = user?.role || 'Membro'

  const getInitials = (nameStr) => {
    if (!nameStr) return 'US'
    const parts = nameStr.trim().split(' ')
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    }
    return nameStr.substring(0, 2).toUpperCase()
  }

  // Fecha o menu ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const bioText = hasPasskey ? 'Atualizar Digital' : 'Cadastrar Digital'

  return (
    <div className="relative" ref={dropdownRef}>
      
      {/* Botão na Header */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 focus:outline-none cursor-pointer rounded-2xl p-1.5 hover:bg-gray-100/80 transition-all duration-200"
      >
        {avatarUrl ? (
          <AppImage 
            src={avatarUrl} 
            alt="Foto de perfil" 
            className="w-9 h-9 rounded-full object-cover shadow-2xs border border-gray-200" 
          />
        ) : (
          <div className="w-9 h-9 rounded-full bg-[#2c4c70] text-white flex items-center justify-center font-black text-xs shadow-2xs">
            {getInitials(user?.name)}
          </div>
        )}

        {/* Nome e Cargo */}
        <div className="hidden sm:flex flex-col text-left">
          <span className="text-xs font-bold text-[#2c4c70] leading-tight truncate max-w-[120px]">
            {name}
          </span>
          <span className="text-[10px] font-semibold text-gray-400 capitalize leading-tight">
            {role}
          </span>
        </div>
      </button>

      {/* Menu Suspenso */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200/80 rounded-2xl shadow-xl py-2 z-990 animate-in fade-in zoom-in-95 duration-150">
          
          {/* Links de Navegação */}
          <div className="py-1">
            <Link 
              href="/profile" 
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50 hover:text-[#2c4c70] transition-colors"
            >
              <FiUser className="w-4 h-4 text-gray-400" />
              <span>Perfil</span>
            </Link>

            <Link 
              href="/messages" 
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50 hover:text-[#2c4c70] transition-colors"
            >
              <FiMessageSquare className="w-4 h-4 text-gray-400" />
              <span>Mensagens</span>
            </Link>

            <Link 
              href="/pricing" 
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50 hover:text-[#2c4c70] transition-colors"
            >
              <FiCreditCard className="w-4 h-4 text-gray-400" />
              <span>Planos</span>
            </Link>

            <Link 
              href="/help" 
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50 hover:text-[#2c4c70] transition-colors"
            >
              <FiHelpCircle className="w-4 h-4 text-gray-400" />
              <span>Ajuda</span>
            </Link>

            <Link 
              href="/lock-screen" 
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50 hover:text-[#2c4c70] transition-colors"
            >
              <FiLock className="w-4 h-4 text-gray-400" />
              <span>Bloquear tela</span>
            </Link>
          </div>

          {/* Rodapé: Botão de Sair + Biometria */}
          <div className="border-t border-gray-100 pt-2 mt-1 px-2 flex items-center gap-2">
            
            <button 
              onClick={() => {
                setIsOpen(false)
                onLogout()
              }}
              className="flex-1 flex items-center gap-2 px-3 py-2 text-xs font-bold text-rose-600   rounded-xl transition-colors cursor-pointer"
            >
              <FiLogOut className="w-4 h-4" />
              <span>Sair</span>
            </button>

            {/* Biometria com Tooltip */}
            <div className="relative">
              {showTooltip && (
                <div className="absolute bottom-full right-0 mb-2 px-2.5 py-1 bg-slate-900 text-white text-[10px] font-bold rounded-lg shadow-xl whitespace-nowrap z-50 pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                  {bioText}
                  <div className="absolute top-full right-3 border-4 border-transparent border-t-slate-900" />
                </div>
              )}
              
              <button 
                onClick={() => {
                  onRegisterBiometrics()
                  setIsOpen(false)
                }}
                onMouseEnter={() => setShowTooltip(true)}
                onMouseLeave={() => setShowTooltip(false)}
                className={`relative p-1.5 rounded-xl transition-colors cursor-pointer flex items-center justify-center ${
                  isRegistering 
                    ? 'bg-emerald-50 text-emerald-600' 
                    : hasPasskey 
                      ? 'bg-gray-100 text-[#2c4c70] hover:bg-gray-200/80' 
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200/80 hover:text-[#e87731]'
                }`}
              >
                <MdFingerprint className="w-6 h-6" />
                
                {hasPasskey && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse border border-white" />
                )}
              </button>
            </div>

          </div>

        </div>
      )}
    </div>
  )
}

