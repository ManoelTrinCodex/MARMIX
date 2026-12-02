'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { getCardapioItems } from '../../services/productApiService'

export function useCardapio(filters) {
  const { search, status, categoryId, page, pageSize } = filters
  const [response, setResponse] = useState({ key: null, data: null, error: null })
  const [reloadKey, setReloadKey] = useState(0)
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const filterKeyRef = useRef(null)

  const reload = useCallback(() => setReloadKey((current) => current + 1), [])
  
  // Key that only changes when filters change (not on reload)
  const filterKey = JSON.stringify({
    search,
    status,
    categoryId,
    page,
    pageSize,
  })
  
  // Key that includes reloadKey for cache busting
  const requestKey = JSON.stringify({
    ...JSON.parse(filterKey),
    reloadKey,
  })

  useEffect(() => {
    let active = true

    // Show loading only on filter changes, not on reload
    const isFilterChange = filterKeyRef.current !== null && filterKeyRef.current !== filterKey
    if (isFilterChange || filterKeyRef.current === null) {
      setIsInitialLoading(true)
    }
    filterKeyRef.current = filterKey

    getCardapioItems({ search, status, categoryId, page, pageSize })
      .then((data) => {
        if (!active) return
        setResponse({ key: requestKey, data, error: null })
        setIsInitialLoading(false)
      })
      .catch((requestError) => {
        if (active) {
          setResponse({ key: requestKey, data: null, error: requestError.message })
          setIsInitialLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [
    search,
    status,
    categoryId,
    page,
    pageSize,
      filterKey,
    requestKey,
  ])

  const data = response.data || {
    items: [],
    categories: [],
    pagination: { page: 1, pageSize: 10, total: 0, totalPages: 1 },
    summary: { total: 0, available: 0, unavailable: 0 },
    adminId: null,
  }

  return {
    items: data.items,
    categories: data.categories,
    pagination: data.pagination,
    summary: data.summary,
    adminId: data.adminId,
    isLoading: isInitialLoading,
    error: response.key === requestKey ? response.error : null,
    reload,
  }
}
