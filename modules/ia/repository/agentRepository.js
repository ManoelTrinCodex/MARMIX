import 'server-only'

/**
 * Repositório do Agente IA
 * Responsável por buscar dados necessários para o contexto do agente:
 * - Itens do cardápio (marmitex_items)
 * - Horários de funcionamento (business_hours)
 * - Dados da empresa (company_profiles)
 */

const CARDAPIO_COLUMNS = `
  id,
  name,
  description,
  image_path,
  status,
  display_order,
  z_index,
  product_prompt,
  category_id,
  categories!inner (
    id,
    name
  )
`

/**
 * Busca todos os itens do cardápio disponíveis para o tenant
 * Ordenados por display_order e z_index
 */
export async function getCardapioForAgent(supabase, adminId) {
  console.log('[AGENT REPO] Fetching cardapio for adminId:', adminId)
  const { data, error } = await supabase
    .from('marmitex_items')
    .select(CARDAPIO_COLUMNS)
    .eq('admin_id', adminId)
    .eq('status', 'available')
    .order('display_order', { ascending: true })
    .order('z_index', { ascending: false })

  if (error) {
    console.error('[AGENT REPO] Error fetching cardapio:', {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint
    })
    throw error
  }
  console.log('[AGENT REPO] Cardapio fetched:', data?.length || 0, 'items')
  return data || []
}

/**
 * Busca horários de funcionamento do tenant
 */
export async function getBusinessHoursForAgent(supabase, adminId) {
  console.log('[AGENT REPO] Fetching business hours for adminId:', adminId)
  const { data, error } = await supabase
    .from('business_hours')
    .select('weekday, opens_at, closes_at, is_enabled')
    .eq('admin_id', adminId)
    .eq('is_enabled', true)
    .order('weekday', { ascending: true })
    .order('opens_at', { ascending: true })

  if (error) {
    console.error('[AGENT REPO] Error fetching business hours:', {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint
    })
    throw error
  }
  console.log('[AGENT REPO] Business hours fetched:', data?.length || 0, 'entries')
  return data || []
}

/**
 * Busca dados da empresa do tenant
 */
export async function getCompanyForAgent(supabase, adminId) {
  console.log('[AGENT REPO] Fetching company for adminId:', adminId)
  const { data, error } = await supabase
    .from('company_profiles')
    .select('company_name, street, street_number, address_complement, neighborhood, city, state, postal_code, country_code, phone, email, whatsapp_phone')
    .eq('admin_id', adminId)
    .maybeSingle()

  if (error) {
    console.error('[AGENT REPO] Error fetching company:', {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint
    })
    throw error
  }
  console.log('[AGENT REPO] Company fetched:', data ? 'found' : 'not found')
  return data
}

/**
 * Verifica se o estabelecimento está aberto no momento atual
 * Baseado no dia da semana e horário atual no timezone do Brasil
 */
export function isBusinessOpen(businessHours) {
  if (!businessHours || businessHours.length === 0) {
    return { isOpen: false, reason: 'Nenhum horário de funcionamento configurado' }
  }

  // Obter dia da semana atual (0=domingo ... 6=sábado) no timezone de São Paulo
  const now = new Date()
  const brazilTime = new Date(now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
  const currentWeekday = brazilTime.getDay() // 0-6
  const currentTime = brazilTime.toTimeString().slice(0, 5) // HH:MM

  // Buscar horários para o dia atual
  const todayHours = businessHours.filter(h => h.weekday === currentWeekday && h.is_enabled)

  if (todayHours.length === 0) {
    return { 
      isOpen: false, 
      reason: 'Estabelecimento fechado hoje',
      currentWeekday,
      currentTime,
    }
  }

  // Verificar se o horário atual está dentro de alguma janela
  for (const hour of todayHours) {
    if (currentTime >= hour.opens_at && currentTime < hour.closes_at) {
      return { 
        isOpen: true, 
        currentWeekday,
        currentTime,
        opensAt: hour.opens_at,
        closesAt: hour.closes_at,
      }
    }
  }

  // Se não está em nenhuma janela, verificar próxima abertura
  const nextOpening = todayHours
    .filter(h => currentTime < h.opens_at)
    .sort((a, b) => a.opens_at.localeCompare(b.opens_at))[0]

  if (nextOpening) {
    return { 
      isOpen: false, 
      reason: `Abre às ${nextOpening.opens_at}`,
      currentWeekday,
      currentTime,
      nextOpensAt: nextOpening.opens_at,
    }
  }

  // Fechado para o resto do dia
  const lastClosing = todayHours
    .sort((a, b) => b.closes_at.localeCompare(a.closes_at))[0]

  return { 
    isOpen: false, 
    reason: `Fechado (último horário encerrou às ${lastClosing.closes_at})`,
    currentWeekday,
    currentTime,
    lastClosesAt: lastClosing.closes_at,
  }
}

/**
 * Formata horários de funcionamento para exibição no prompt do agente
 */
export function formatBusinessHoursForPrompt(businessHours) {
  if (!businessHours || businessHours.length === 0) {
    return 'Horários de funcionamento não configurados.'
  }

  const weekdays = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']
  
  const grouped = {}
  for (const hour of businessHours) {
    if (!hour.is_enabled) continue
    const dayName = weekdays[hour.weekday]
    if (!grouped[dayName]) grouped[dayName] = []
    grouped[dayName].push(`${hour.opens_at} - ${hour.closes_at}`)
  }

  const lines = Object.entries(grouped).map(([day, times]) => 
    `${day}: ${times.join(', ')}`
  )

  return lines.length > 0 ? lines.join('\n') : 'Horários de funcionamento não configurados.'
}

/**
 * Formata cardápio para exibição no prompt do agente
 */
export function formatCardapioForPrompt(cardapioItems) {
  if (!cardapioItems || cardapioItems.length === 0) {
    return 'Cardápio vazio no momento.'
  }

  const byCategory = {}
  for (const item of cardapioItems) {
    const catName = item.categories?.name || 'Sem categoria'
    if (!byCategory[catName]) byCategory[catName] = []
    byCategory[catName].push(item.name)
  }

  const lines = []
  for (const [category, names] of Object.entries(byCategory)) {
    lines.push(`\n${category}:`)
    for (const name of names) {
      lines.push(`- ${name}`)
    }
  }

  return lines.join('\n').trim()
}

/**
 * Busca todo o contexto necessário para o agente
 */
export async function getAgentContext(supabase, adminId) {
  const [cardapio, businessHours, company] = await Promise.all([
    getCardapioForAgent(supabase, adminId),
    getBusinessHoursForAgent(supabase, adminId),
    getCompanyForAgent(supabase, adminId),
  ])

  const openStatus = isBusinessOpen(businessHours)

  return {
    cardapio,
    businessHours,
    company,
    openStatus,
    formattedCardapio: formatCardapioForPrompt(cardapio),
    formattedBusinessHours: formatBusinessHoursForPrompt(businessHours),
  }
}