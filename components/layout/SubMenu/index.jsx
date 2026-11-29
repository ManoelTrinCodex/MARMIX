 
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi'

export function SubMenu({ items, title = 'Menu de Opções' }) {
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)

  return (
    <div className={`w-full lg:w-64 shrink-0 transition-all duration-300 ease-in-out ${isCollapsed ? 'lg:!w-20' : 'lg:!w-64'}`}>
      
      {/* 📱 MOBILE: Menu em Pílulas Horizontal com Ícones e Scroll Suave */}
      <div className="block lg:hidden overflow-x-auto no-scrollbar mb-6 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
        <nav className="flex space-x-2.5 min-w-max">
          {items.map((tab) => {
            const isActive = tab.path === '/settings' 
              ? pathname === '/settings' 
              : pathname.startsWith(tab.path)
            
            const Icon = tab.icon
            return (
              <Link
                key={tab.path}
                href={tab.path}
                className={`inline-flex items-center gap-2.5 px-4 py-3 text-xs font-bold rounded-2xl transition-all shadow-xs whitespace-nowrap border ${
                  isActive
                    ? 'bg-[#2c4c70] text-white border-[#2c4c70] shadow-md scale-[1.02]'
                    : 'bg-white text-gray-600 hover:bg-gray-50 border-gray-200/80'
                }`}
              >
                <div className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors ${
                  isActive ? 'bg-white/15 text-[#e87731]' : 'bg-gray-100 text-gray-500'
                }`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span>{tab.name}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* 💻 DESKTOP: Sidebar Lateral Colapsável Suave */}
      <nav className={`hidden lg:flex flex-col bg-white p-3.5 rounded-3xl border border-gray-200/80 shadow-sm relative w-full overflow-hidden transition-all duration-300`}>
        
        {/* Header da Sidebar com Botão de Toggle Alinhado à Direita quando Aberto */}
        <div className={`w-full flex items-center ${isCollapsed ? 'justify-center mb-3' : 'justify-between px-1 py-1 mb-2'} border-b border-gray-100 pb-3`}>
          <span className={`text-[10px] font-black uppercase tracking-wider text-gray-400 transition-opacity duration-200 overflow-hidden whitespace-nowrap ${isCollapsed ? 'opacity-0 w-0' : 'opacity-100 w-auto'}`}>
            {title}
          </span>
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            title={isCollapsed ? "Expandir menu" : "Recolher menu"}
            className={`w-8 h-8 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-600 flex items-center justify-center transition-all border border-gray-200/60 shadow-xs cursor-pointer flex-shrink-0 ${isCollapsed ? 'mx-auto' : 'ml-auto'}`}
          >
            {isCollapsed ? <FiChevronRight className="w-4 h-4 text-[#e87731]" /> : <FiChevronLeft className="w-4 h-4 text-gray-500" />}
          </button>
        </div>
        
        {/* Lista de Abas */}
        <div className="w-full space-y-2">
          {items.map((tab) => {
            const isActive = tab.path === '/settings' 
              ? pathname === '/settings' 
              : pathname.startsWith(tab.path)
            
            const Icon = tab.icon
            
            return (
              <Link
                key={tab.path}
                href={tab.path}
                title={isCollapsed ? tab.name : undefined}
                className={`group relative flex items-center ${isCollapsed ? 'justify-center p-3 py-2' : 'justify-between px-3.5 py-2'} rounded-2xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-[#2c4c70] text-white shadow-md'
                    : 'text-gray-600 hover:bg-slate-50 hover:text-gray-900'
                }`}
              >
                <div className="flex items-center min-w-max">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all flex-shrink-0 ${
                    isActive 
                      ? '  text-[#ff9b5c] shadow-inner' 
                      : 'bg-gray-100 text-gray-500 group-hover:bg-gray-200/70 group-hover:text-gray-700'
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  
                  {/* Texto com controle estrito de opacidade e largura para evitar quebra */}
                  <span className={`font-bold transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
                    isCollapsed ? 'w-0 opacity-0 ml-0' : 'w-auto opacity-100 ml-3'
                  }`}>
                    {tab.name}
                  </span>
                </div>                
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

