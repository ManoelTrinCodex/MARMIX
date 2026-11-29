
'use client'

import { useState, useEffect } from 'react'
import { Sidebar } from '../Sidebar'
import { Header } from '../Header'

export function DashboardLayout({ children }) {
  const [isExpanded, setIsExpanded] = useState(true)

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 620) {
        setIsExpanded(false)
      } else {
        setIsExpanded(true)
      }
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const toggleSidebar = () => {
    setIsExpanded(!isExpanded)
  }

  return (
    <div className="flex h-screen bg-[#f1f3f5] overflow-hidden relative">
      
      <Sidebar isExpanded={isExpanded} toggleSidebar={toggleSidebar} />
      
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out">
        <Header toggleSidebar={toggleSidebar} />
        
        <main className="flex-1 min-h-0 flex flex-col overflow-auto sm:p-4">
          {children}
        </main>
      </div>
    </div>
  )
}
