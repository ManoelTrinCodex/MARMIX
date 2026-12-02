import { z } from 'zod'

/**
 * Schema para validação da requisição do agente IA
 * Recebe dados do n8n via webhook Evolution API
 */
export const agentRequestSchema = z.object({
  // Identificação do tenant (admin_id)
  tenantId: z.string().uuid('tenantId deve ser um UUID válido'),
  
  // Identificação da conversa/sessão
  sessionId: z.string().min(1, 'sessionId é obrigatório'),
  
  // Mensagem do usuário
  message: z.string().min(1, 'Mensagem não pode ser vazia').max(4000, 'Mensagem muito longa'),
  
  // Metadados opcionais do WhatsApp
  metadata: z.object({
    phoneNumber: z.string().optional(),
    contactName: z.string().optional(),
    messageId: z.string().optional(),
    timestamp: z.number().optional(),
  }).optional(),
  
  // Contexto adicional (opcional)
  context: z.object({
    // Histórico da conversa (últimas N mensagens)
    history: z.array(z.object({
      role: z.enum(['user', 'assistant']),
      content: z.string(),
      timestamp: z.number().optional(),
    })).max(20).optional(),
    
    // Dados do cliente se conhecido
    customer: z.object({
      id: z.string().uuid().optional(),
      name: z.string().optional(),
      phone: z.string().optional(),
    }).optional(),
  }).optional(),
})

/**
 * Schema para resposta estruturada do agente
 */
export const agentResponseSchema = z.object({
  // Resposta principal para o usuário
  response: z.string().min(1, 'Resposta não pode ser vazia'),
  
  // Ações sugeridas (opcional)
  actions: z.array(z.object({
    type: z.enum(['show_menu', 'show_hours', 'transfer_human', 'create_order', 'none']),
    label: z.string().optional(),
    data: z.record(z.unknown()).optional(),
  })).optional(),
  
  // Metadados da resposta
  metadata: z.object({
    // Se deve transferir para humano
    handoff: z.boolean().default(false),
    // Motivo do handoff
    handoffReason: z.string().optional(),
    // Confiança da resposta (0-1)
    confidence: z.number().min(0).max(1).default(1),
    // Tokens utilizados
    tokensUsed: z.number().optional(),
  }).optional(),
})

/**
 * Schema para validação de item do cardápio (para contexto do agente)
 */
export const cardapioItemForAgentSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  imagePath: z.string().nullable(),
  status: z.enum(['available', 'unavailable', 'archived']),
  displayOrder: z.number().int(),
  zIndex: z.number().int(),
  productPrompt: z.string().nullable(),
  category: z.object({
    id: z.string().uuid(),
    name: z.string(),
  }).nullable(),
})

/**
 * Schema para horários de funcionamento (para contexto do agente)
 */
export const businessHoursForAgentSchema = z.object({
  weekday: z.number().int().min(0).max(6), // 0=domingo ... 6=sábado
  opensAt: z.string().regex(/^\d{2}:\d{2}$/), // HH:MM
  closesAt: z.string().regex(/^\d{2}:\d{2}$/), // HH:MM
  isEnabled: z.boolean(),
})

/**
 * Schema para configuração do agente (prompt do sistema)
 */
export const agentSystemPromptSchema = z.object({
  // Prompt base do sistema
  basePrompt: z.string().min(1),
  
  // Instruções específicas do cardápio (vem do productPrompt dos itens)
  menuInstructions: z.string().optional(),
  
  // Horários de funcionamento formatados
  businessHours: z.string().optional(),
  
  // Dados da empresa
  companyData: z.object({
    name: z.string().optional(),
    address: z.string().optional(),
    phone: z.string().optional(),
  }).optional(),
})

/**
 * @typedef {z.infer<typeof agentRequestSchema>} AgentRequest
 * @typedef {z.infer<typeof agentResponseSchema>} AgentResponse
 * @typedef {z.infer<typeof cardapioItemForAgentSchema>} CardapioItemForAgent
 * @typedef {z.infer<typeof businessHoursForAgentSchema>} BusinessHoursForAgent
 * @typedef {z.infer<typeof agentSystemPromptSchema>} AgentSystemPrompt
 */