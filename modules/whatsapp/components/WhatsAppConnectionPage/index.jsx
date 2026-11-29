'use client'

import { useEffect } from 'react'
import Image from 'next/image'
import {
  FiArrowUpRight,
  FiCheck,
  FiClock,
  FiLock,
  FiMessageCircle,
  FiRefreshCw,
  FiShield,
  FiSmartphone,
  FiZap,
  FiWifiOff,
} from 'react-icons/fi'
import { toast } from 'react-hot-toast'
import { ConnectionStatusBadge } from '../ConnectionStatusBadge'
import { PhoneNumberForm } from '../PhoneNumberForm'
import { useWhatsAppConnection } from '../../hooks/useWhatsAppConnection'

const setupSteps = [
  'Cadastre o número que será usado no atendimento',
  'Crie a instância segura na Evolution API',
  'Leia o QR Code e confirme a conexão',
]

// Página que combina cadastro do telefone, QR Code temporário e progresso da conexão.
export function WhatsAppConnectionPage() {
  const {
    connection,
    error,
    isLoading,
    isSaving,
    loadConnection,
    qrCode,
    refreshConnectionStatus,
    savePhone,
  } = useWhatsAppConnection()

  // Carrega o estado salvo ao montar a tela.
  useEffect(() => {
    loadConnection()
  }, [loadConnection])

  // Consulta o status enquanto o QR aguarda leitura; o timer para ao sair desse estado.
  useEffect(() => {
    if (connection?.status !== 'qr_pending') {
      return undefined
    }

    let isActive = true
    let timeoutId

    const pollConnectionStatus = async () => {
      const result = await refreshConnectionStatus()
      if (!isActive) {
        return
      }

      if (result.success && result.connection?.status === 'connected') {
        toast.success('WhatsApp conectado com sucesso.')
        return
      }

      if (result.success && result.connection?.status === 'disconnected') {
        return
      }

      timeoutId = setTimeout(pollConnectionStatus, 3000)
    }

    timeoutId = setTimeout(pollConnectionStatus, 3000)

    return () => {
      isActive = false
      clearTimeout(timeoutId)
    }
  }, [connection?.status, refreshConnectionStatus])

  // Encaminha o envio ao hook e comunica o resultado de forma visível.
  const handleSavePhone = async (phoneNumber) => {
    const result = await savePhone(phoneNumber)
    if (result.success) {
      if (result.connection.status === 'connected') {
        toast.success('O WhatsApp já está conectado.')
      } else if (result.qrCode) {
        toast.success('QR Code pronto. Leia o código com o WhatsApp para concluir a conexão.')
      } else {
        toast.success('A instância foi processada pelo n8n.')
      }
      return
    }

    toast.error(result.error || 'Não foi possível salvar o número.')
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-8">
      {/* Cabeçalho e alerta de erros de API. */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">
            <FiZap className="h-3.5 w-3.5" />
            Canais de atendimento
          </div>
          <h1 className="text-2xl font-black tracking-tight text-gray-950 sm:text-3xl">
            Conexão do WhatsApp
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            Prepare o número da sua empresa para conectar o WhatsApp ao TRX com a Evolution API.
          </p>
        </div>

        <ConnectionStatusBadge status={connection?.status} />
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadConnection}
            className="inline-flex items-center gap-2 self-start font-bold text-red-800 hover:text-red-950 sm:self-auto"
          >
            <FiRefreshCw className="h-4 w-4" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* Painel principal: mostra número, estado, QR ou instruções de reconexão. */}
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#17231f] p-6 text-white shadow-xl shadow-emerald-950/10 sm:p-8 lg:p-10">
        <div className="absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 -z-10 h-80 w-80 rounded-full bg-orange-400/10 blur-3xl" />

        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#25D366] text-white shadow-lg shadow-emerald-950/30">
                <FiMessageCircle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-200">
                  WhatsApp Business
                </p>
                <p className="mt-1 text-sm font-semibold text-white/70">Seu canal, sob seu controle</p>
              </div>
            </div>

            <h2 className="mt-7 max-w-xl text-2xl font-black leading-tight tracking-tight sm:text-3xl">
              Uma conexão simples, segura e pronta para crescer.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
              Vincule um número ao espaço da sua empresa. A conexão será isolada por conta
              e preparada para as automações que serão executadas pelo n8n.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <FiShield className="h-4 w-4 shrink-0 text-emerald-300" />
                Acesso por empresa
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <FiLock className="h-4 w-4 shrink-0 text-emerald-300" />
                Sem chaves no navegador
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <FiRefreshCw className="h-4 w-4 shrink-0 text-emerald-300" />
                Reconexão pela instância
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-400">
                  Estado do canal
                </p>
                <p className="mt-1 text-lg font-extrabold text-white">
                  {connection?.phone_number || 'Nenhum número cadastrado'}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-emerald-300">
                <FiSmartphone className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-5 flex min-h-32 flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-black/10 px-4 py-5 text-center">
              {connection?.status === 'connected' ? (
                <>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
                    <FiCheck className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-bold text-white">Canal conectado</p>
                  <p className="mt-1 text-xs text-slate-400">A conexão foi confirmada pelo provedor.</p>
                </>
              ) : qrCode ? (
                <>
                  <div className="rounded-2xl bg-white p-3 shadow-xl">
                    <Image
                      src={qrCode}
                      alt="QR Code temporário para conectar o WhatsApp"
                      width={220}
                      height={220}
                      unoptimized
                      className="h-44 w-44 sm:h-52 sm:w-52"
                    />
                  </div>
                  <p className="mt-3 text-sm font-bold text-white">Leia o QR Code</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
                    No WhatsApp, acesse Aparelhos conectados e escolha Conectar aparelho.
                  </p>
                </>
              ) : connection?.status === 'qr_pending' ? (
                <>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-slate-300">
                    <FiClock className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-bold text-white">QR Code não está mais disponível</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
                    Por segurança, o código não é salvo. Gere um novo QR para continuar.
                  </p>
                </>
              ) : connection?.status === 'disconnected' ? (
                <>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-slate-300">
                    <FiWifiOff className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-bold text-white">WhatsApp desconectado</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
                    Gere um novo QR Code para reconectar este número.
                  </p>
                </>
              ) : connection?.status === 'error' ? (
                <>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-400/10 text-red-300">
                    <FiRefreshCw className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-bold text-white">Não foi possível conectar</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
                    Revise a configuração do webhook n8n e tente novamente.
                  </p>
                </>
              ) : (
                <>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-slate-300">
                    <FiClock className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-bold text-white">QR Code da conexão</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
                    Informe o número e inicie a conexão para gerar um código temporário.
                  </p>
                </>
              )}
            </div>

            {connection?.instance_name && (
              <div className="mt-4 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-400">Instância reservada</span>
                <span className="font-mono font-semibold text-slate-200">
                  {connection.instance_name}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Formulário de cadastro ao lado das etapas e notas de privacidade. */}
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        {isLoading ? (
          <div className="flex min-h-72 items-center justify-center rounded-3xl border border-gray-200 bg-white">
            <FiRefreshCw className="h-6 w-6 animate-spin text-[#e87731]" />
          </div>
        ) : (
          <PhoneNumberForm
            key={connection?.id || 'new-whatsapp-connection'}
            initialPhoneNumber={connection?.phone_number || ''}
            connection={connection}
            isSaving={isSaving}
            onSubmit={handleSavePhone}
          />
        )}

        <section className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
              <FiArrowUpRight className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-gray-900">
                Como funciona
              </h2>
              <p className="mt-1 text-sm leading-6 text-gray-500">
                A conexão completa será ativada em etapas.
              </p>
            </div>
          </div>

          <ol className="mt-6 space-y-5">
            {setupSteps.map((step, index) => {
              const isComplete = index === 0
                ? Boolean(connection?.phone_number)
                : index === 1
                  ? ['creating', 'qr_pending', 'connected'].includes(connection?.status)
                  : connection?.status === 'connected'

              return (
                <li key={step} className="flex gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                      isComplete
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {isComplete ? <FiCheck className="h-4 w-4" /> : index + 1}
                  </span>
                  <span className="pt-1 text-sm font-semibold leading-5 text-gray-700">
                    {step}
                  </span>
                </li>
              )
            })}
          </ol>

          <div className="mt-6 rounded-2xl bg-gray-50 p-4">
            <p className="text-xs font-bold text-gray-700">Privacidade e segurança</p>
            <p className="mt-1 text-xs leading-5 text-gray-500">
              O número é associado ao identificador do administrador do espaço. Nenhuma
              chave da Evolution, token ou QR Code é salvo nesta tabela.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
