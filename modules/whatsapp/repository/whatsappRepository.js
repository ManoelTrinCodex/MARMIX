import 'server-only'
import { AppError } from '@/libs/errors/AppError'

// Colunas que podem ser retornadas ao fluxo da aplicação, sem segredos do provedor.
const connectionFields =
  'id, admin_id, instance_name, phone_number, provider, status, connected_at, updated_at'

// Cria acesso privilegiado apenas no servidor; a autorização do usuário é feita na rota.
async function getAdminClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new AppError(
      'A variável SUPABASE_SERVICE_ROLE_KEY não está configurada no servidor.',
      'SUPABASE_SERVICE_ROLE_KEY_MISSING',
      'repo:whatsapp'
    )
  }

  const { supabaseAdmin } = await import('@/libs/supabase/admin')
  return supabaseAdmin
}

// Carrega a conexão do espaço identificado pelo administrador raiz.
export async function getWhatsAppConnection(adminId) {
  const supabaseAdmin = await getAdminClient()
  const { data, error } = await supabaseAdmin
    .from('whatsapp_connections')
    .select(connectionFields)
    .eq('admin_id', adminId)
    .maybeSingle()

  if (error) {
    throw new AppError(
      'Não foi possível carregar a conexão do WhatsApp.',
      'WHATSAPP_CONNECTION_FETCH_ERROR',
      'repo:whatsapp:getConnection',
      error
    )
  }

  return data
}

// Valida conflitos com a conexão atual e cria/atualiza o registro inicial do número.
export async function saveWhatsAppPhone({ adminId, userId, phoneNumber }) {
  const supabaseAdmin = await getAdminClient()
  const { data: current, error: lookupError } = await supabaseAdmin
    .from('whatsapp_connections')
    .select('id, phone_number, status')
    .eq('admin_id', adminId)
    .maybeSingle()

  if (lookupError) {
    throw new AppError(
      'Não foi possível verificar a conexão atual do WhatsApp.',
      'WHATSAPP_CONNECTION_LOOKUP_ERROR',
      'repo:whatsapp:savePhone',
      lookupError
    )
  }

  // Não permite trocar de número enquanto uma instância está sendo criada ou conectada.
  if (
    current &&
    ['creating', 'qr_pending', 'connected'].includes(current.status) &&
    current.phone_number !== phoneNumber
  ) {
    throw new AppError(
      'Desconecte o número atual antes de cadastrar outro.',
      'WHATSAPP_CONNECTION_ACTIVE',
      'repo:whatsapp:savePhone',
      null,
      409
    )
  }

  // Reutiliza o registro existente quando o mesmo número já está em processamento.
  if (
    current &&
    current.phone_number === phoneNumber &&
    ['creating', 'qr_pending', 'connected', 'pending_setup'].includes(current.status)
  ) {
    return getWhatsAppConnection(adminId)
  }

  // O nome determinístico mantém uma instância por espaço entre tentativas de conexão.
  const instanceName = `trx_${adminId.replace(/-/g, '')}`
  const { data, error } = await supabaseAdmin
    .from('whatsapp_connections')
    .upsert(
      {
        admin_id: adminId,
        created_by: userId,
        provider: 'evolution',
        instance_name: instanceName,
        phone_number: phoneNumber,
        status: 'pending_setup',
        connected_at: null,
        last_error: null,
      },
      { onConflict: 'admin_id' }
    )
    .select(connectionFields)
    .single()

  if (error) {
    throw new AppError(
      'Não foi possível salvar o número do WhatsApp.',
      'WHATSAPP_CONNECTION_SAVE_ERROR',
      'repo:whatsapp:savePhone',
      error
    )
  }

  return data
}

// Persiste status, horário de conexão e eventual código de erro retornado pelo provedor.
export async function updateWhatsAppConnectionStatus({
  adminId,
  status,
  connectedAt = null,
  lastError = null,
}) {
  const supabaseAdmin = await getAdminClient()
  const { data, error } = await supabaseAdmin
    .from('whatsapp_connections')
    .update({
      status,
      connected_at: connectedAt,
      last_error: lastError,
    })
    .eq('admin_id', adminId)
    .select(connectionFields)
    .single()

  if (error) {
    throw new AppError(
      'Não foi possível atualizar o estado da conexão do WhatsApp.',
      'WHATSAPP_CONNECTION_STATUS_ERROR',
      'repo:whatsapp:updateStatus',
      error
    )
  }

  return data
}
