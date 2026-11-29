'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useEmployees } from '@/modules/employees/hooks/useEmployees'
import { EmployeeMetrics } from '@/modules/employees/components/EmployeeMetrics'
import { EmployeeFilters } from '@/modules/employees/components/EmployeeFilters'
import { EmployeeList } from '@/modules/employees/components/EmployeeList'
import { Pagination } from '@/components/ui/Pagination'
import { Button } from '@/components/ui/Button'
import { Title } from '@/components/ui/Title'
import { Paragraph } from '@/components/ui/Paragraph'
import { FiUsers, FiUserPlus } from 'react-icons/fi'

export default function EmployeesPage() {
  const router = useRouter()
  const {
    employees,
    pagination,
    isLoading,
    filters,
    fetchEmployees,
    handlePageChange,
    handleFilterChange,
  } = useEmployees()

  useEffect(() => {
    fetchEmployees(1)
  }, [fetchEmployees])

  return (
    <div className="h-full min-h-0 flex flex-col gap-5">
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <Title
            H={2}
            text={
              <span className="flex items-center gap-2">
                <FiUsers className="w-5 h-5 text-[#2c4c70]" /> Gestão de Colaboradores
              </span>
            }
            className="text-base font-extrabold text-gray-900 tracking-tight"
          />
          <Paragraph
            text="Gerencie funcionários, acessos ao sistema, papéis e situação trabalhista."
            className="text-xs font-semibold text-gray-400 mt-0.5"
          />
        </div>

        <Button
          type="button"
          onClick={() => router.push('/employees/new')}
          variant="gradient"
          leftIcon={FiUserPlus}
          className="w-48! px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer"
        >
          Novo Colaborador
        </Button>
      </div>

      {/* MÉTRICAS */}
      <EmployeeMetrics employees={employees} />

      {/* FILTROS DE BUSCA */}
      <EmployeeFilters filters={filters} onFilterChange={handleFilterChange} />

      {/* LISTAGEM DE COLABORADORES */}
      <div className="flex-1 min-h-0 border">
        <EmployeeList
          employees={employees}
          isLoading={isLoading}
          onViewDetails={(id) => router.push(`/employees/${id}`)}
           onEdit={(emp) => router.push(`/employees/${emp.id}/edit`)}
        />
      </div>

      {/* PAGINAÇÃO */}
      <Pagination
        currentPage={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={handlePageChange}
      />
    </div>
  )
}

