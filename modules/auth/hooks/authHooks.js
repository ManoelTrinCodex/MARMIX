 

'use client'

import { createClient } from '@/libs/supabase/client'
import { useState } from 'react'
import { loginSchema, registerSchema, forgotPasswordSchema, resetPasswordSchema } from '../schemas/zodSchemas'
import { 
    loginService, 
    registerService, 
    forgotPasswordService, 
    updatePasswordService, 
    logoutService, 
    loginWithPasskeyService, 
    resetAndRegisterPasskeyService,
    googleLoginService,
} from '../services/authServices'
import { useAuthStore } from '../store/useAuthStore'
import { usePermissions, mergePermissions } from '@/libs/permissions/permissionHelpers'

import { AppError, getZodError } from '@/libs/errors/AppError'

export function useAuth() {
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState(null)
    
    const { user, setUser, logout } = useAuthStore()

    // Função padronizada para registrar erros no console do Dev
    const logDevError = (err, fallbackSource) => {
        const source = err.source || fallbackSource;
        const code = err.code || 'UNKNOWN_ERROR';
        console.error(`🚨 [ERRO RASTREADO]`);
        console.error(`📍 Origem: ${source}`);
        console.error(`🏷️ Código: ${code}`);
        console.error(`💬 Mensagem: ${err.message}`);
        if (err.details) console.error(`🔍 Detalhes:`, err.details);
    }

    const login = async (formData) => {
        setIsLoading(true)
        setError(null)

        try {
            // Validação instantânea no Front com Zod + AppError
            const validation = loginSchema.safeParse(formData)
            if (!validation.success) {
                throw new AppError(getZodError(validation), 'ZOD_VALIDATION', 'hook:auth:login')
            }

            const data = await loginService(validation.data)
            
            // Mescla permissões globais + permissões da empresa
            const userWithPermissions = {
                ...data.user,
                effectivePermissions: mergePermissions(
                    data.user?.permissions,
                    data.user?.companyPermissions
                )
            }
            
            setUser(userWithPermissions)
             
            return { success: true, user: userWithPermissions }
        } catch (err) {
            logDevError(err, 'hook:auth:login')
            setError(err.message)
            return { success: false, error: err.message, code: err.code }
        } finally {
            setIsLoading(false)
        }
    }

    const register = async (formData) => {
        setIsLoading(true)
        setError(null)

        try {
            const validation = registerSchema.safeParse(formData)
            if (!validation.success) {
                throw new AppError(getZodError(validation), 'ZOD_VALIDATION', 'hook:auth:register')
            }

            const data = await registerService(validation.data)
            
            // Mescla permissões globais + permissões da empresa
            const userWithPermissions = {
                ...data.user,
                effectivePermissions: mergePermissions(
                    data.user?.permissions,
                    data.user?.companyPermissions
                )
            }
            
            setUser(userWithPermissions)

            return { success: true, user: userWithPermissions }
        } catch (err) {
            logDevError(err, 'hook:auth:register')
            setError(err.message)
            return { success: false, error: err.message, code: err.code }
        } finally {
            setIsLoading(false)
        }
    }

    const loginWithGoogle = async (termsAccepted) => {
        setIsLoading(true)
        setError(null)

        try {
            await googleLoginService(termsAccepted)
        } catch (err) {
            logDevError(err, 'hook:auth:google')
            setError(err.message)
            setIsLoading(false)
        }
    }

    const resetPassword = async (email) => {
        setIsLoading(true)
        setError(null)

        try {
            const validation = forgotPasswordSchema.safeParse({ email })
            if (!validation.success) {
                throw new AppError(getZodError(validation), 'ZOD_VALIDATION', 'hook:auth:resetPassword')
            }

            await forgotPasswordService(validation.data)
            return { success: true }
        } catch (err) {
            logDevError(err, 'hook:auth:resetPassword')
            setError(err.message)
            return { success: false, error: err.message, code: err.code }
        } finally {
            setIsLoading(false)
        }
    }

    const updatePassword = async (formData) => {
        setIsLoading(true)
        setError(null)

        try {
            const validation = resetPasswordSchema.safeParse(formData)
            if (!validation.success) {
                throw new AppError(getZodError(validation), 'ZOD_VALIDATION', 'hook:auth:updatePassword')
            }

            await updatePasswordService(validation.data)
            return { success: true }
        } catch (err) {
            logDevError(err, 'hook:auth:updatePassword')
            setError(err.message)
            return { success: false, error: err.message, code: err.code }
        } finally {
            setIsLoading(false)
        }
    }

    const logoutUser = async () => {
        setIsLoading(true)
        setError(null)

        try {
            const supabase = createClient()
            await supabase.auth.signOut()
            await logoutService()
        } catch (err) {
            logDevError(err, 'hook:auth:logout')
        } finally {
            logout()
            setIsLoading(false)
        }

        return { success: true }
    }

    const loginWithBiometrics = async () => {
        setIsLoading(true)
        setError(null)

        try {
            const data = await loginWithPasskeyService()
            
            if (data?.user) {
                const userWithPermissions = {
                    ...data.user,
                    effectivePermissions: mergePermissions(
                        data.user?.permissions,
                        data.user?.companyPermissions
                    )
                }
                setUser(userWithPermissions)
                return { success: true, user: userWithPermissions }
            }
            throw new AppError('Falha ao autenticar por biometria.', 'BIO_AUTH_FAILED', 'hook:auth:biometrics')
        } catch (err) {
            // Timeout ou cancelamento do usuário (não é erro de sistema)
            if (
                err.name === "NotAllowedError" ||
                err.message?.includes("User cancelled") ||
                err.message?.includes("cancelled") ||
                err.message?.includes("timed out") ||
                err.message?.includes("not allowed")
            ) {
                setIsLoading(false)
                return { success: false, cancelled: true }
            }

            logDevError(err, 'hook:auth:biometrics')
            setError(err.message)
            return { success: false, error: err.message, code: err.code }
        } finally {
            setIsLoading(false)
        }
    }

    const registerBiometricKey = async () => {
        setIsLoading(true)
        setError(null)

        try {
            const data = await resetAndRegisterPasskeyService()
            return { success: true, data }
        } catch (err) {
            logDevError(err, 'hook:auth:registerBiometricKey')
            setError(err.message)
            return { success: false, error: err.message, code: err.code }
        } finally {
            setIsLoading(false)
        }
    }

    // Hook de permissões para uso fácil em componentes
    const permissions = usePermissions(user)

    return {
        user,
        logout,
        isLoading,
        error,
        login, 
        logoutUser,
        register, 
        resetPassword, 
        loginWithGoogle,
        updatePassword,
        loginWithBiometrics,
        registerBiometricKey,
        // Permissões expostas para uso direto
        permissions,
        // Helpers de conveniência
        canAccess: permissions.canAccess,
        can: permissions.can,
        canRead: permissions.canRead,
        canCreate: permissions.canCreate,
        canUpdate: permissions.canUpdate,
        canDelete: permissions.canDelete,
        isGlobalAdmin: permissions.isGlobalAdmin,
        isCompanyAdmin: permissions.isCompanyAdmin,
    }
}

