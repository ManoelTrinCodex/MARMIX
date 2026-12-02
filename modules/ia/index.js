/**
 * Módulo IA - Agente de Atendimento Marmix
 * 
 * Exporta todas as funcionalidades do agente de IA para atendimento via WhatsApp
 * Organizado em camadas:
 * - schemas: Validação Zod (entrada/saída)
 * - repository: Acesso a dados (Supabase)
 * - services: Lógica de negócio e orquestração
 * - hooks: React hooks para frontend (futuro)
 */

// Schemas
export * from './schemas/agentSchemas'

// Repository
export * from './repository/agentRepository'

// Services
export * from './services/agentService'

// Tipos principais re-exportados para conveniência
export type {
  AgentRequest,
  AgentResponse,
  CardapioItemForAgent,
  BusinessHoursForAgent,
  AgentSystemPrompt,
} from './schemas/agentSchemas'