'use client'

import { useParams, useRouter } from 'next/navigation'
import { EmployeeDetails } from '@/modules/employees/components/EmployeeDetails'

/** Exibe os dados e os históricos do colaborador identificado pela URL. */
export default function EmployeeDetailsPage() {
  const { id } = useParams()
  const router = useRouter()

  return (
    <EmployeeDetails
      employeeId={id}
      onBack={() => router.push('/employees')}
      onEdit={() => router.push(`/employees/${id}/edit`)}
    />
  )
}
