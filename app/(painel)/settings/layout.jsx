"use client";

import { Title } from "@/components/ui/Title";
import { Paragraph } from "@/components/ui/Paragraph";
import { FiSettings } from "react-icons/fi";

export default function ConfigLayout({ children }) {
  return (
    <div className="w-full flex flex-col px-2 sm:px-4 lg:px-6 py-2 animate-in fade-in duration-200 transition-all duration-300 ease-in-out">
      {/* Cabeçalho Compacto e 100% Fluido - Fixo no topo */}
      <header className="sticky top-0 z-10 bg-[#f1f3f5]/90 backdrop-blur-md pt-1 pb-3 mb-4 border-b border-gray-200/80 -mx-2 px-2 sm:-mx-4 sm:px-4 lg:-mx-6 lg:px-6 transition-all duration-300 ease-in-out flex-shrink-0">
        <div className="w-full transition-all duration-300">
          <Title
            H={1}
            text={
              <span className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center shadow-2xs flex-shrink-0">
                  <FiSettings className="w-4 h-4 text-[#e87731]" />
                </div>
                <span>Configurações do Sistema</span>
              </span>
            }
            className="text-lg sm:text-xl font-black text-[#2c4c70] tracking-tight"
          />
          <Paragraph
            text="Gerencie as preferências da sua conta, parâmetros corporativos e credenciais de segurança."
            className="text-xs font-semibold text-gray-500 mt-0.5 ml-0 sm:ml-[42px]"
          />
        </div>
      </header>

      {/* Área Principal de Conteúdo */}
      <main className="flex-1 overflow-y-auto">
        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-md p-4 sm:p-5 transition-all duration-300 ease-in-out">
          {children}
        </div>
      </main>
    </div>
  );
}
