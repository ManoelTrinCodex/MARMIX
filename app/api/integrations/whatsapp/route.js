import { NextResponse } from 'next/server'
import { createClient } from '@/libs/supabase/server'
import { AppError, getZodError } from '@/libs/errors/AppError'
import {
  getWhatsAppConnection,
  saveWhatsAppPhone,
  updateWhatsAppConnectionStatus,
} from '@/modules/whatsapp/repository/whatsappRepository'
import { saveWhatsAppPhoneSchema } from '@/modules/whatsapp/schemas/whatsappSchemas'
import { getEvolutionConnectionState } from '@/modules/whatsapp/services/evolutionApiService'
import { getEvolutionWebhookAction } from '@/modules/whatsapp/services/evolutionWebhookAction'
import { createOrReconnectEvolutionInstance } from '@/modules/whatsapp/services/evolutionWebhookService'

// Valida a sessão e resolve o administrador raiz que identifica o espaço/tenant.
async function getWorkspaceContext() {
  const supabase = await createClient()
  const { data: authData, error: authError } = await supabase.auth.getUser()
  const user = authData?.user

  if (authError || !user) {
    throw new AppError(
      'Sua sessão expirou. Entre novamente para continuar.',
      'AUTH_REQUIRED',
      'api:integrations:whatsapp',
      authError,
      401
    )
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, admin_id, role')
    .eq('id', user.id)
    .maybeSingle()

  if (profileError) {
    throw new AppError(
      'Não foi possível validar o perfil do usuário.',
      'PROFILE_LOOKUP_ERROR',
      'api:integrations:whatsapp',
      profileError
    )
  }

  if (!profile) {
    throw new AppError(
      'O perfil do usuário não foi encontrado.',
      'PROFILE_NOT_FOUND',
      'api:integrations:whatsapp',
      null,
      403
    )
  }

  return {
    supabase,
    user,
    profile,
    // Colaboradores herdam o admin_id; o administrador raiz usa o próprio id.
    adminId: profile.admin_id || profile.id,
  }
}

// Converte erros internos em uma resposta JSON uniforme sem expor detalhes em produção.
function errorResponse(error) {
  const isAppError = error instanceof AppError || error?.name === 'AppError'
  const status = isAppError ? error.status : 500
  const hasSafeDiagnostics = [
    'N8N_WEBHOOK_CONTRACT_INVALID',
    'N8N_WEBHOOK_HTTP_ERROR',
  ].includes(error?.code)
  const payload = {
    success: false,
    error: {
      message: isAppError ? error.message : 'Ocorreu um erro interno ao acessar o WhatsApp.',
      code: isAppError ? error.code : 'INTERNAL_SERVER_ERROR',
      source: isAppError ? error.source : 'api:integrations:whatsapp',
      details:
        process.env.NODE_ENV === 'development'
          ? hasSafeDiagnostics
            ? error.details
            : error.message
          : undefined,
    },
  }

  console.error(
    `🔴 [API ERROR] Origem: ${payload.error.source} | Code: ${payload.error.code}`,
    error
  )

  return NextResponse.json(payload, { status })
}

// Retorna a conexão do espaço e sincroniza estados QR pendentes com a Evolution.
export async function GET() {
  try {
    const { adminId } = await getWorkspaceContext()
    let connection = await getWhatsAppConnection(adminId)

    // Revalida estados pendentes e conectados para refletir desconexões externas ao app.
    if (connection && ['qr_pending', 'connected'].includes(connection.status)) {
      const providerStatus = await getEvolutionConnectionState(connection.instance_name)
      if (providerStatus !== connection.status) {
        // Persiste o estado confirmado e mantém connected_at apenas enquanto estiver conectado.
        connection = await updateWhatsAppConnectionStatus({
          adminId,
          status: providerStatus,
          connectedAt:
            providerStatus === 'connected'
              ? connection.connected_at || new Date().toISOString()
              : null,
          lastError: null,
        })
      }
    }

    return NextResponse.json(
      { success: true, connection },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return errorResponse(error)
  }
}

// Valida e registra o telefone, solicita a criação/reconexão pelo n8n e devolve o resultado.
export async function POST(request) {
  try {
    const context = await getWorkspaceContext()

    // Apenas o administrador raiz pode configurar a conexão compartilhada pelo espaço.
    if (
      context.profile.role !== 'admin' ||
      context.adminId !== context.profile.id
    ) {
      throw new AppError(
        'Somente o administrador raiz pode configurar a conexão do espaço.',
        'WHATSAPP_ADMIN_REQUIRED',
        'api:integrations:whatsapp',
        null,
        403
      )
    }

    // Exige JSON válido e aplica o schema de telefone antes de acessar o banco.
    let body
    try {
      body = await request.json()
    } catch {
      throw new AppError(
        'O corpo da solicitação precisa ser um JSON válido.',
        'INVALID_JSON',
        'api:integrations:whatsapp',
        null,
        400
      )
    }

    const validation = saveWhatsAppPhoneSchema.safeParse(body)
    if (!validation.success) {
      throw new AppError(
        getZodError(validation),
        'VALIDATION_ERROR',
        'api:integrations:whatsapp',
        validation.error.flatten(),
        400
      )
    }

    // Lê o estado anterior antes de salvar, pois a persistência pode convertê-lo em pending_setup.
    const previousConnection = await getWhatsAppConnection(context.adminId)
    const webhookAction = getEvolutionWebhookAction(previousConnection)

    // Salva ou reutiliza o registro vinculado ao espaço e ao usuário autenticado.
    let connection = await saveWhatsAppPhone({
      adminId: context.adminId,
      userId: context.user.id,
      phoneNumber: validation.data.phoneNumber,
    })

    // Evita criar outra instância quando o número já está conectado.
    if (connection.status === 'connected') {
      return NextResponse.json(
        { success: true, connection, qrCode: null },
        { headers: { 'Cache-Control': 'no-store' } }
      )
    }

    // Marca o início do processo antes de chamar o webhook externo.
    await updateWhatsAppConnectionStatus({
      adminId: context.adminId,
      status: 'creating',
      connectedAt: null,
      lastError: null,
    })

    let result
    // Se o n8n/Evolution falhar, registra o erro para a interface e preserva a falha original.
    try {
      result = await createOrReconnectEvolutionInstance(connection, webhookAction)
    } catch (error) {
      try {
        await updateWhatsAppConnectionStatus({
          adminId: context.adminId,
          status: 'error',
          connectedAt: null,
          lastError: error.code || 'N8N_WEBHOOK_ERROR',
        })
      } catch (statusError) {
        console.error(
          '🔴 [API ERROR] Não foi possível registrar a falha da conexão WhatsApp.',
          statusError
        )
      }

      throw error
    }

    // Persiste o estado confirmado pelo webhook e devolve o QR somente na resposta HTTP.
    connection = await updateWhatsAppConnectionStatus({
      adminId: context.adminId,
      status: result.status,
      connectedAt: result.status === 'connected' ? new Date().toISOString() : null,
      lastError: null,
    })

    return NextResponse.json(
      { success: true, connection, qrCode: result.qrCode },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return errorResponse(error)
  }
}
