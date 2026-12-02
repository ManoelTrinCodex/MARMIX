import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from 'react-hot-toast'



const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "Marmix — Sistema de Gestão e Vendas",
    template: "%s | Marmix",
  },
  description: "Plataforma SaaS corporativa para gestão de vendas, controle de saldos, carteiras e trilha de auditoria de segurança.",
  
  // 1. Defina a URL base oficial do seu sistema em produção
  metadataBase: new URL('https://marmix.com.br'), 

  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: 'https://marmix.com.br',
    title: 'Marmix — Sistema de Gestão e Vendas',
    description: 'Plataforma SaaS corporativa para gestão de vendas, controle de saldos, carteiras e trilha de auditoria.',
    siteName: 'Marmix',
    
    // 2. Configure a imagem aqui (o Next.js junta o metadataBase com o caminho da imagem)
    images: [
      {
        url: '/og-image.png', // Caminho da imagem dentro da pasta public
        width: 1200,          // Largura obrigatória recomendada
        height: 630,          // Altura obrigatória recomendada
        alt: 'Marmix Preview - Sistema de Gestão e Vendas',
      },
    ],
  },

  twitter: {
    card: 'summary_large_image',
    title: 'Marmix — Sistema de Gestão e Vendas',
    description: 'Plataforma SaaS corporativa para gestão de vendas, controle de saldos e carteiras.',
    images: ['/og-image.png'], // Imagem também para o Twitter/X
  },

  robots: {
    index: true,
    follow: true,
  },
};



export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {children}
         {/* Configuração do Toast com as cores TRX */}
        <Toaster 
          position="top-center"
          reverseOrder={false}
          toastOptions={{
            // Estilo padrão da caixinha (Fundo azul escuro com texto branco)
            style: {
              background: '#2c4c70',
              color: '#fff',
              borderRadius: '12px',
              padding: '16px',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.1)',
            },
            // Estilo específico para Sucesso (Usa o Azul principal do T)
            success: {
              iconTheme: {
                primary: '#4a77a8', 
                secondary: '#fff',
              },
            },
            // Estilo específico para Erro (Usa o Vermelho do X)
            error: {
              iconTheme: {
                primary: '#c43a41',
                secondary: '#fff',
              },
            },
            // Estilo para alertas/avisos (Pode usar o Laranja do R)
            // Chamado no código via toast('Mensagem', { icon: '⚠️' })
          }}
        />
      </body>
    </html>
  );
}
