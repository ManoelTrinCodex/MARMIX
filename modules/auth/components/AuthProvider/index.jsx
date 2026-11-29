'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/libs/supabase/client'
import { useAuthStore } from '@/modules/auth/store/useAuthStore'
import { PageLoader } from '@/components/ui/Loadings/PageLoader'

export function AuthProvider({ children }) {
  const { setUser, logout } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [isInitializing, setIsInitializing] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    let profileChannel = null
    let isMounted = true

    const fetchUserProfile = async (userId) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()
      return profile
    }

    const initializeAuthAndRealtime = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()

        if (!isMounted) return

        if (session?.user) {
          const profile = await fetchUserProfile(session.user.id)
          if (!isMounted) return

          // CORREÇÃO: Mescla a sessão do Auth com os dados da tabela profiles
          setUser({ ...session.user, ...(profile || {}) })

          if (profileChannel) {
            supabase.removeChannel(profileChannel)
          }

          profileChannel = supabase.channel(`public:profiles:id=eq.${session.user.id}`)
          profileChannel
            .on(
              'postgres_changes',
              {
                event: 'UPDATE',
                schema: 'public',
                table: 'profiles',
                filter: `id=eq.${session.user.id}`,
              },
              async (payload) => {
                const { data: { session: currentSession } } = await supabase.auth.getSession()
                if (currentSession?.user && isMounted) {
                  setUser({
                    ...currentSession.user,
                    ...payload.new,
                  })
                }
              }
            )
            .subscribe()
        } else {
          logout()
        }
      } catch (error) {
        console.error('Erro na inicialização da auth:', error)
      } finally {
        if (isMounted) {
          setIsInitializing(false)
        }
      }
    }

    initializeAuthAndRealtime()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return

      if (session?.user) {
        const profile = await fetchUserProfile(session.user.id)
        if (isMounted) {
          setUser({ ...session.user, ...(profile || {}) })
        }
      } else {
        logout()
      }
    })

    return () => {
      isMounted = false
      subscription?.unsubscribe()
      if (profileChannel) {
        supabase.removeChannel(profileChannel)
      }
    }
  }, [setUser, logout])

  useEffect(() => {
    setTimeout(() => setLoading(false), 2000)
  }, [])

  if (isInitializing || loading) {
    return <PageLoader />
  }

  return children
}

 
