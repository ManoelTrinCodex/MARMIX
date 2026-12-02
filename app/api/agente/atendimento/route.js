import { NextResponse } from 'next/server'
import { createClient } from '@/libs/supabase/server'
import { supabaseAdmin } from '@/libs/supabase/admin'
import { AppError, getZodError } from '@/libs/errors/AppError'
import { agentRequestSchema } from '@/modules/ia/schemas/agentSchemas'
import { processAgentRequest } from '@/modules/ia/services/agentService'

/**
 * Valida a sessão e resolve o tenant (admin_id)
 * Para webhook do n8n, usamos o tenantId enviado no body
 */
async function getWorkspaceContext(request) {
  // Para webhook do n8n, o tenantId vem no body
  // Para chamadas autenticadas do painel, usamos a sessão
  const authHeader = request.headers.get('authorization')
  
  if (authHeader?.startsWith('Bearer ')) {
    // Chamada autenticada via token - usa client com cookies
    const supabase = await createClient()
    const token = authHeader.slice(7)
    const { data: { user }, error } = await supabase.auth.getUser(token)
    
    if (error || !user) {
      throw new AppError(
        'Token inválido ou expirado.',
        'INVALID_TOKEN',
        'api:agente:atendimento',
        error,
        401
      )
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, admin_id, role')
      .eq('id', user.id)
      .maybeSingle()

    if (profileError || !profile) {
      throw new AppError(
        'Perfil não encontrado.',
        'PROFILE_NOT_FOUND',
        'api:agente:atendimento',
        profileError,
        403
      )
    }

    return {
      supabase,
      user,
      profile,
      adminId: profile.admin_id || profile.id,
      isAuthenticated: true,
    }
  }

  // Webhook do n8n - validação via secret compartilhado
  const webhookSecret = request.headers.get('x-webhook-secret')
  const expectedSecret = process.env.N8N_AGENT_WEBHOOK_SECRET?.trim()
  
  if (!expectedSecret || webhookSecret !== expectedSecret) {
    throw new AppError(
      'Webhook secret inválido.',
      'INVALID_WEBHOOK_SECRET',
      'api:agente:atendimento',
      null,
      401
    )
  }

  // Para webhook, usa supabaseAdmin (service role) para bypass RLS
  return {
    supabase: supabaseAdmin,
    user: null,
    profile: null,
    adminId: null, // Será obtido do body
    isAuthenticated: false,
  }
}

function errorResponse(error) {
  const isAppError = error instanceof AppError || error?.name === 'AppError'
  const status = isAppError ? error.status : 500
  const payload = {
    success: false,
    error: {
      message: isAppError ? error.message : 'Erro interno no agente de atendimento.',
      code: isAppError ? error.code : 'INTERNAL_SERVER_ERROR',
      source: isAppError ? error.source : 'api:agente:atendimento',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    },
  }

  console.error(
    `🔴 [AGENTE API ERROR] Origem: ${payload.error.source} | Code: ${payload.error.code}`,
    error
  )

  return NextResponse.json(payload, { status })
}

/**
 * POST /api/agente/atendimento
 * Endpoint principal para o agente IA processar mensagens do WhatsApp via n8n
 * 
 * Body esperado (validado por agentRequestSchema):
 * {
 *   tenantId: "uuid",           // admin_id do tenant
 *   sessionId: "string",        // ID da sessão/conversa
 *   message: "string",          // Mensagem do usuário
 *   metadata: { ... },          // Opcional: phoneNumber, contactName, etc.
 *   context: {                  // Opcional
 *     history: [...],           // Histórico da conversa
 *     customer: { ... }         // Dados do cliente
 *   }
 * }
 */
export async function POST(request) {
  try {
    const context = await getWorkspaceContext(request)
    
    let body
    try {
      body = await request.json()
    } catch {
      throw new AppError(
        'Corpo da requisição deve ser JSON válido.',
        'INVALID_JSON',
        'api:agente:atendimento',
        null,
        400
      )
    }

    // Se não autenticado (webhook n8n), tenantId vem no body
    if (!context.isAuthenticated) {
      const validation = agentRequestSchema.safeParse(body)
      if (!validation.success) {
        throw new AppError(
          getZodError(validation),
          'VALIDATION_ERROR',
          'api:agente:atendimento',
          validation.error.flatten(),
          400
        )
      }
      context.adminId = validation.data.tenantId
    } else {
      // Se autenticado, usa o adminId do perfil
      // Mas permite override via body para admins testando
      if (body.tenantId && context.profile.role === 'admin') {
        context.adminId = body.tenantId
      }
    }

    if (!context.adminId) {
      throw new AppError(
        'Tenant não identificado.',
        'TENANT_NOT_FOUND',
        'api:agente:atendimento',
        null,
        400
      )
    }

    // Processar a requisição com o agente
    const result = await processAgentRequest(context.supabase, {
      ...body,
      tenantId: context.adminId,
    })

    return NextResponse.json(
      { success: true, ...result },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return errorResponse(error)
  }
}

/**
 * GET /api/agente/atendimento
 * Health check e informações do agente
 */
export async function GET() {
  return NextResponse.json({
    success: true,
    agent: 'Marmix IA Atendimento',
    version: '1.0.0',
    status: 'operational',
    capabilities: [
      'menu_consultation',
      'hours_consultation',
      'order_taking',
      'human_handoff',
    ],
    endpoints: {
      process: 'POST /api/agente/atendimento',
      health: 'GET /api/agente/atendimento',
    },
  })
}