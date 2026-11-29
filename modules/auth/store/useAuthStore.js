import { create } from 'zustand'
import { mergePermissions } from '@/libs/permissions/permissionHelpers'

export const useAuthStore = create((set) => ({
  user: null,
  setUser: (user) => {
    // Mescla permissões globais + permissões da empresa automaticamente
    const userWithPermissions = user ? {
      ...user,
      effectivePermissions: mergePermissions(
        user.permissions,
        user.companyPermissions
      )
    } : null
    set({ user: userWithPermissions })
  },
  logout: () => set({ user: null }),
}))
