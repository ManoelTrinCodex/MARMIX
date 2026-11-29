'use client'

import { useParams, useRouter } from 'next/navigation'
import { EmployeeForm } from '@/modules/employees/components/EmployeeForm'
import { Title } from '@/components/ui/Title'

/** Edita progressivamente o colaborador identificado pela URL. */
export default function EmployeeEditPage() {
  const { id } = useParams()
  const router = useRouter()

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <Title H={1} text="Editar Colaborador" className="text-xl font-black text-gray-800" />
      <EmployeeForm employeeId={id} onCancel={() => router.push(`/employees/${id}`)} />
    </div>
  )
}
