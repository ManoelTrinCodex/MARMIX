'use client'

import { useCallback, useState } from 'react'
import {
  getWhatsAppConnectionService,
  saveWhatsAppPhoneService,
} from '../services/whatsappService'

// Mantém sincronizados os dados da conexão, o QR temporário e o estado dos formulários.
export function useWhatsAppConnection() {
  const [connection, setConnection] = useState(null)
  const [qrCode, setQrCode] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState(null)

  // Carrega o registro existente ao abrir a tela e limpa QR quando já não é utilizável.
  const loadConnection = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const currentConnection = await getWhatsAppConnectionService()
      setConnection(currentConnection)
      if (['connected', 'disconnected'].includes(currentConnection?.status)) {
        setQrCode(null)
      }
      return { success: true, connection: currentConnection }
    } catch (requestError) {
      setError(requestError.message)
      return { success: false, error: requestError.message }
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Atualiza o status durante o polling sem ativar novamente o indicador inicial de carregamento.
  const refreshConnectionStatus = useCallback(async () => {
    try {
      const currentConnection = await getWhatsAppConnectionService()
      setConnection(currentConnection)
      setError(null)

      if (['connected', 'disconnected'].includes(currentConnection?.status)) {
        setQrCode(null)
      }

      return { success: true, connection: currentConnection }
    } catch (requestError) {
      setError(requestError.message)
      return { success: false, error: requestError.message }
    }
  }, [])

  // Envia o número e guarda o QR apenas no estado em memória do navegador.
  const savePhone = useCallback(async (phoneNumber) => {
    setIsSaving(true)
    setError(null)

    try {
      const result = await saveWhatsAppPhoneService(phoneNumber)
      setConnection(result.connection)
      setQrCode(result.qrCode || null)
      return {
        success: true,
        connection: result.connection,
        qrCode: result.qrCode || null,
      }
    } catch (requestError) {
      setError(requestError.message)
      return { success: false, error: requestError.message }
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    connection,
    qrCode,
    error,
    isLoading,
    isSaving,
    loadConnection,
    refreshConnectionStatus,
    savePhone,
  }
}
