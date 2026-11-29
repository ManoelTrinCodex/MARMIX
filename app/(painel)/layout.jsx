
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { AuthProvider } from '@/modules/auth/components/AuthProvider'


export const metadata = {
  title: 'Painel Marmix',
  description: 'Sistema Logístico e Financeiro',
}

export default function PainelRootLayout({ children }) {
  return (
    <AuthProvider>
      <DashboardLayout>
        {children}
      </DashboardLayout>
    </AuthProvider>
  )
}

