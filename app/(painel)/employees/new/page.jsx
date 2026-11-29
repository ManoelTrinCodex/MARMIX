'use client'

import { useRouter } from 'next/navigation'
import { EmployeeForm } from '@/modules/employees/components/EmployeeForm'
import { Title } from '@/components/ui/Title'

/** Página de cadastro de um novo colaborador. */
export default function NewEmployeePage() {
  const router = useRouter()

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <Title H={1} text="Novo Colaborador" className="text-xl font-black text-gray-800" />
      <EmployeeForm onCancel={() => router.push('/employees')} />
    </div>
  )
}
