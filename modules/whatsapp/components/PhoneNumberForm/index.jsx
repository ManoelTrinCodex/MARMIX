'use client'

import { useState } from 'react'
import { FiArrowRight, FiGlobe, FiSmartphone } from 'react-icons/fi'
import { Button } from '@/components/ui/Button'

export function PhoneNumberForm({
  initialPhoneNumber = '',
  connection,
  isSaving,
  onSubmit,
}) {
  const [phoneNumber, setPhoneNumber] = useState(initialPhoneNumber)
  // Deriva o bloqueio do campo e o texto do botão a partir do estado da conexão.
  const isConnected = connection?.status === 'connected'
  const isActive = ['creating', 'qr_pending', 'connected'].includes(connection?.status)
  const actionLabel = isConnected
    ? 'Número conectado'
    : connection?.status === 'qr_pending'
      ? 'Gerar novo QR Code'
      : connection?.status === 'disconnected'
        ? 'Reconectar WhatsApp'
        : connection?.status === 'error' || connection?.status === 'creating'
          ? 'Tentar conexão novamente'
          : 'Criar instância e gerar QR Code'

  const handleSubmit = (event) => {
    event.preventDefault()
    // A validação detalhada do formato ocorre no schema da API.
    onSubmit(phoneNumber)
  }

  return (
    <section className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#e87731]">
          <FiSmartphone className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-extrabold tracking-tight text-gray-900">
            Número do WhatsApp
          </h2>
          <p className="mt-1 text-sm leading-6 text-gray-500">
            Informe o número que será vinculado ao espaço da sua empresa.
          </p>
        </div>
      </div>

      {/* O formulário coleta o telefone; a API inicia a conexão somente após o envio. */}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="whatsapp-phone" className="mb-2 block text-sm font-bold text-gray-700">
            Número com código do país
          </label>
          <div className="relative">
            <FiGlobe className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              id="whatsapp-phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="+55 11 99999-9999"
              value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.target.value)}
              disabled={isSaving || isActive}
              required
              aria-describedby="whatsapp-phone-help"
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm font-semibold text-gray-900 outline-none transition placeholder:font-medium placeholder:text-gray-400 focus:border-[#e87731] focus:bg-white focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
          <p id="whatsapp-phone-help" className="mt-2 text-xs leading-5 text-gray-500">
            Inclua o código internacional. Exemplo para o Brasil: +55 seguido do DDD e número.
          </p>
        </div>

        <Button
          type="submit"
          variant="accent"
          isLoading={isSaving}
          disabled={isConnected || !phoneNumber.trim()}
          rightIcon={FiArrowRight}
          className="rounded-xl py-3 font-bold shadow-sm"
        >
          {actionLabel}
        </Button>
      </form>

      {/* Explica ao usuário quais dados são persistidos e que o QR não fica salvo. */}
      <div className="mt-5 flex gap-3 rounded-2xl border border-blue-100 bg-blue-50/80 p-4">
        <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
        <p className="text-xs leading-5 text-blue-900">
          O QR Code é temporário e não é gravado no banco. Apenas o número, o nome da
          instância e o status da conexão são persistidos.
        </p>
      </div>
    </section>
  )
}
