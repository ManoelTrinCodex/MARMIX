'use client'

import { useCallback, useState } from 'react'
import { getCompany, saveCompany } from '../services/companyApiService'

export function useCompany() {
  const [company, setCompany] = useState(null)
  const [adminId, setAdminId] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const fetchCompany = useCallback(async () => {
    setIsLoading(true)
    try {
      const data = await getCompany()
      setCompany(data.company)
      setAdminId(data.adminId)
      return data
    } finally {
      setIsLoading(false)
    }
  }, [])

  const updateCompany = useCallback(async (payload) => {
    setIsSaving(true)
    try {
      const data = await saveCompany(payload)
      setCompany(data.company)
      setAdminId(data.adminId)
      return { success: true, ...data }
    } catch (error) {
      return { success: false, error: error.message }
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    company,
    adminId,
    isLoading,
    isSaving,
    fetchCompany,
    updateCompany,
  }
}
