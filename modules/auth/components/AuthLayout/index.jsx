

import { Logo } from '@/components/ui/Logo'
import { AppImage } from '@/components/ui/AppImage'
import { Title } from '@/components/ui/Title'
import { Paragraph } from '@/components/ui/Paragraph'

export function AuthLayout({
  children,
  badgeText = 'Automação & Pedidos via Bot',
  titlePrefix = 'BEM-VINDO AO',
  description = 'Gestão inteligente para restaurantes, pizzarias e espetarias. Automatize pedidos via bot, organize a cozinha e controle caixa e entregas em tempo real.',
}) {
  // Imagens focadas em tecnologia, automação de fluxos, dados e atendimento via bot
  const IMAGE_TOP_RIGHT =
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=2070&auto=format&fit=crop'
  const IMAGE_BOTTOM_LEFT =
    'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=2070&auto=format&fit=crop'
  const IMAGE_EXTRA =
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=2070&auto=format&fit=crop'

  return (
    <main className="min-h-screen bg-[#f4f7f9] flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 relative">
      <div className="bg-white w-full max-w-[1000px] min-h-[600px] rounded-[32px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] overflow-hidden grid grid-cols-1 md:grid-cols-2 relative">
        {/* Lado Esquerdo */}
        <div className="bg-slate-900 p-8 py-6 md:p-10 text-white flex flex-col justify-center relative overflow-hidden">
          {/* Efeitos de Iluminação (Glow) de fundo */}
          <div className="absolute -top-20 -left-20 w-96 h-96 bg-[#4a77a8]/25 blur-[120px] rounded-full pointer-events-none" />
          <div className="absolute -bottom-32 -right-20 w-[28rem] h-[28rem] bg-[#e87731]/20 blur-[120px] rounded-full pointer-events-none" />

          {/* Imagem Circular Superior Direita - Métricas e Automação */}
          <div className="absolute -top-24 -right-24 w-[320px] h-[320px] md:w-[370px] md:h-[370px] rounded-full border border-white/10 shadow-2xl pointer-events-none overflow-hidden hidden md:block">
            <AppImage
              src={IMAGE_TOP_RIGHT}
              alt="Painel de dados e automação em tempo real"
              className="w-full h-full object-cover opacity-70"
              unoptimized
            />
            <div className="absolute inset-0 bg-gradient-to-bl from-slate-950/35 via-slate-950/65 to-slate-900/90" />
          </div>

          {/* Círculo Extra (Meio Direita) - Fluxos e Código */}
          <div className="absolute bottom-28 -right-12 w-[150px] h-[150px] rounded-full border border-white/10 shadow-xl pointer-events-none overflow-hidden hidden md:block opacity-75">
            <AppImage
              src={IMAGE_EXTRA}
              alt="Automação de processos e fluxos digitais"
              className="w-full h-full object-cover"
              unoptimized
            />
            <div className="absolute inset-0 bg-slate-950/45 mix-blend-multiply" />
          </div>

          {/* Imagem Circular Inferior Esquerda - Hardware e Tecnologia */}
          <div className="absolute -bottom-28 -left-28 w-[280px] h-[280px] md:w-[310px] md:h-[310px] rounded-full border border-white/10 shadow-2xl pointer-events-none overflow-hidden hidden md:block">
            <AppImage
              src={IMAGE_BOTTOM_LEFT}
              alt="Infraestrutura tecnológica e automação"
              className="w-full h-full object-cover opacity-70"
              unoptimized
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-slate-950/90 via-slate-950/60 to-transparent" />
          </div>

          {/* Círculo de Contorno */}
          <div className="absolute top-10 left-10 w-24 h-24 rounded-full border border-white/10 pointer-events-none hidden md:block" />

          {/* Conteúdo Principal */}
          <div className="relative z-10 flex flex-col justify-center my-auto">
            <span className="inline-block bg-white/10 backdrop-blur-md border border-white/15 text-white text-[10px] font-bold uppercase tracking-widest px-4 py-2 rounded-full mb-6 w-fit shadow-lg">
              {badgeText}
            </span>

            <Title
              H={2}
              text={titlePrefix}
              className="text-sm md:text-base font-medium text-gray-300 tracking-[0.2em] mb-2"
            />

            <Title
              H={1}
              text={<Logo fontSize="3rem" iconSize="h-30" />}
              className="text-4xl md:text-5xl font-black tracking-tight mb-6"
            />

            <Paragraph
              text={description}
              className="text-xs text-gray-200 leading-relaxed max-w-[340px] font-medium"
            />
          </div>
        </div>

        {/* Lado Direito */}
        <div className="p-4 sm:p-6 py-10 md:p-14 flex flex-col justify-center bg-white relative">
          <div className="relative z-10 w-full max-w-sm mx-auto p-3">
            {children}
          </div>
        </div>
      </div>

      {/* Copyright */}
      <Paragraph
        text={`© ${new Date().getFullYear()} Marmix. Todos os direitos reservados.`}
        className="text-[0.7rem] text-gray-500 font-medium mt-3"
      />
    </main>
  )
}
