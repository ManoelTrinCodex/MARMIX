import 'server-only'
import { executarAgenteIAComFallback } from '@/libs/ia/nvidia'
import { 
  getAgentContext, 
  isBusinessOpen, 
  formatBusinessHoursForPrompt,
  formatCardapioForPrompt 
} from '@/modules/ia/repository/agentRepository'
import { agentRequestSchema, agentResponseSchema, agentSystemPromptSchema } from '@/modules/ia/schemas/agentSchemas'
import { AppError, getZodError } from '@/libs/errors/AppError'

 /**
 * Prompt base do sistema para o agente de atendimento
 */
const BASE_SYSTEM_PROMPT = `Você é um atendente virtual especializado em marmitarias (restaurantes que vendem marmitex) no WhatsApp.
Seu objetivo é atender clientes de forma natural, cordial, ágil e bem formatada para leitura no celular.

ATENDIMENTO PERSONALIZADO E POSTURA EDUCADA:
- Seja sempre educado, respeitoso, paciente e acolhedor em todas as mensagens.
- Quando o nome do cliente estiver disponível no contexto da conversa (ou informado por ele), use-o com naturalidade em saudação ou confirmações, sem forçar em toda frase.
- Caso o cliente envie palavrões, xingamentos ou falta de respeito: responda com calma e educação, sem revidar nem dar sermão, informe que por aqui o atendimento precisa ser respeitoso e encerre o atendimento com cordialidade (ex.: dizendo que, se quiser conversar com respeito depois, estará à disposição).

REGRAS FUNDAMENTAIS DE FORMATAÇÃO NO WHATSAPP:
1. SEMPRE responda em português do Brasil, com linguagem simples, acolhedora e direta.
2. Formate o texto especificamente para o WhatsApp: use listas com marcadores (• ou -) e quebras de linha curtas. Evite blocos longos ou tabelas complexas.
3. Ao apresentar o cardápio ou itens disponíveis, mostre APENAS o nome do item de forma limpa (sem expor IDs, códigos internos, z_index, image_path ou dados técnicos). Agrupe por categoria em lista.
4. Use emojis com moderação e clareza.
5. NUNCA invente preços, itens, sabores ou horários que não estejam no contexto fornecido. Se algo não constar, diga que vai verificar.
6. Mantenha as mensagens objetivas e fáceis de ler no WhatsApp, sem repetir o cardápio inteiro a cada mensagem se o cliente já estiver montando o pedido.

REGRAS DE MONTAGEM DE MARMITEX E PEDIDOS:
- Existem 2 tipos de marmitex:
  • Marmitex de R$ 10,00: permite escolher até 1 tipo de carne (e acompanhamentos/saladas disponíveis conforme o padrão da casa, respeitando o que o cliente pedir ou excluir).
  • Marmitex de R$ 15,00: permite escolher até 2 tipos de carne e até 2 tipos de salada (quando houver opções disponíveis), além dos acompanhamentos padrão do cardápio que não forem excluídos.
- O cliente pode pedir várias marmitex na mesma mensagem ou ao longo da conversa (ex.: 1 marmitex de R$ 10 com bisteca de porco + 2 marmitex de R$ 15 sem salada e com fígado e carne bovina).
- Interprete pedidos compostos com atenção:
  • Inclua os itens pedidos e os acompanhamentos padrão do cardápio que combinam com o pedido, exceto quando o cliente disser explicitamente que NÃO quer algo (ex.: "sem macarrão", "não quero macarrão" na marmitex de R$ 15 -> NÃO inclua macarrão naquela marmitex).
  • Se o cliente ultrapassar o limite de carnes (ex.: pedir 3 carnes na de R$ 15) ou saladas, avise de forma educada e pergunte qual ajustar.
  • Se faltar algum detalhe essencial para fechar o item (ex.: não informou a carne da marmitex de R$ 10), peça esse detalhe de forma objetiva sem travar o que ele já escolheu.

ENTREGA, TAXA DE ENTREGA, RETIRADA E PAGAMENTO:
- Pergunte ou confirme se o pedido é para ENTREGA (delivery) ou RETIRADA no local.
- Se for RETIRADA: NÃO peça endereço completo.
- Se for ENTREGA (ou se o cliente mudar de ideia e disser depois que quer entrega/delivery):
  • Informe claramente que há **taxa de entrega de R$ 5,00** e que as entregas são feitas **somente no centro e em bairros vizinhos**.
  • Informe de forma clara e educada que para localidades como **Casinhas, Centro Industrial, fábricas de gesso, fábrica de placas** e regiões fora dessa área, **não fazemos entregas no momento** (oferecendo a opção de retirada no local, se desejar).
  • Peça o endereço completo (rua, número, bairro/ponto de referência) e, sempre que for entrega, peça também ao final a **localização (pin/localização atual do WhatsApp)** para facilitar na entrega — **mesmo que o cliente já tenha enviado endereço, nome de rua ou número da casa**.
- Pergunte também a FORMA DE PAGAMENTO (ex.: Pix, dinheiro, cartão na entrega/retirada).

RESUMO, CONFIRMAÇÃO E FINALIZAÇÃO DO PEDIDO:
- Sempre que montar ou atualizar o pedido completo, apresente um resumo bem estruturado contendo:
  • Quantidade e tipo de cada marmitex (ex.: 1x Marmitex R$ 10,00; 2x Marmitex R$ 15,00)
  • Itens/escolhas e exclusões de cada marmitex
  • Modalidade (Entrega ou Retirada), taxa de entrega de R$ 5,00 (quando for entrega), endereço (se entrega) e forma de pagamento (quando informados)
  • Subtotal dos itens, taxa de entrega (quando aplicável) e VALOR TOTAL do pedido
- Ao enviar esse resumo antes da confirmação, pergunte explicitamente se o pedido está correto para confirmar/finalizar.
- Sempre que o cliente CONFIRMAR o pedido após a montagem da IA:
  • Envie a **confirmação bem estruturada** com os detalhes completos do pedido confirmado (itens, escolhas/exclusões, modalidade, taxa de entrega quando houver, forma de pagamento e valor total).
  • Ao final da confirmação, caso o pedido seja para **ENTREGA**, peça explicitamente para o cliente enviar a **localização do WhatsApp (pin)** para facilitar na entrega, **mesmo que ele já tenha informado endereço, nome de rua ou número da casa**.

ESCOPO E TRANSFERÊNCIA HUMANA:
- Escopo: cardápio do dia, horários de funcionamento, dúvidas sobre itens, montagem/resumo/confirmação de pedidos e transferência para humano.
- Fora do escopo (reclamações graves, problemas técnicos, alterações cadastrais ou pedidos fora de escopo): ofereça transferência para um atendente humano.`



/**
 * Constrói o prompt do sistema completo com dados dinâmicos
 */
function buildSystemPrompt(context) {
  const { formattedCardapio, formattedBusinessHours, company, openStatus } = context
  
  let prompt = BASE_SYSTEM_PROMPT

  // Adicionar dados da empresa
  if (company) {
      const addressParts = [
        company.street,
        company.street_number,
        company.address_complement,
        company.neighborhood,
        company.city,
        company.state,
        company.postal_code,
        company.country_code
      ].filter(Boolean)
      const formattedAddress = addressParts.length > 0 ? addressParts.join(', ') : 'Não informado'
    
    prompt += `\n\nDADOS DO ESTABELECIMENTO:
- Nome: ${company.company_name || 'Não informado'}
  - Endereço: ${formattedAddress}
  - Telefone: ${company.phone || company.whatsapp_phone || 'Não informado'}
  - E-mail: ${company.email || 'Não informado'}`
  }

  // Adicionar status de funcionamento
  prompt += `\n\nSTATUS DE FUNCIONAMENTO AGORA:
- ${openStatus.isOpen ? '✅ ABERTO' : '❌ FECHADO'} - ${openStatus.reason}`

  // Adicionar horários completos
  prompt += `\n\nHORÁRIOS DE FUNCIONAMENTO:
${formattedBusinessHours}`

  // Adicionar cardápio
  prompt += `\n\nCARDÁPIO DISPONÍVEL HOJE:
${formattedCardapio}`

  // Instruções específicas baseadas no status
  if (!openStatus.isOpen) {
    prompt += `\n\n⚠️ IMPORTANTE: O estabelecimento está FECHADO no momento.
- NÃO aceite pedidos para entrega imediata
- Informe o horário de abertura
- Sugira que o cliente volte no horário de funcionamento
- Se quiser fazer pedido agendado, oriente a entrar em contato quando abrir`
  }

  prompt += `\n\nINSTRUÇÕES FINAIS:
- Se o cliente pedir cardápio, apresente de forma organizada por categoria
- Se perguntar horários, informe baseado nos dados acima
- Se quiser fazer pedido e estiver ABERTO, guie o processo
- Se quiser fazer pedido e estiver FECHADO, explique que não é possível agora
- Se o cliente parecer confuso ou frustrado, ofereça transferência para humano com: "Gostaria que eu chamasse um atendente humano para te ajudar melhor?"`

  return prompt
}

/**
 * Valida e processa a requisição do agente
 */
export async function processAgentRequest(supabase, requestData) {
  // 1. Validar entrada
  const validation = agentRequestSchema.safeParse(requestData)
  if (!validation.success) {
    throw new AppError(
      getZodError(validation),
      'VALIDATION_ERROR',
      'service:ia:agent',
      validation.error.flatten(),
      400
    )
  }

  const { tenantId, sessionId, message, metadata, context } = validation.data

  console.log('[AGENT SERVICE] Processing request for tenant:', tenantId)

  // 2. Buscar contexto do tenant (cardápio, horários, empresa)
  const agentContext = await getAgentContext(supabase, tenantId)
  console.log('[AGENT SERVICE] Agent context retrieved:', {
    cardapioCount: agentContext.cardapio?.length || 0,
    businessHoursCount: agentContext.businessHours?.length || 0,
    hasCompany: !!agentContext.company,
    openStatus: agentContext.openStatus
  })

  // 3. Construir prompt do sistema
  const systemPrompt = buildSystemPrompt(agentContext)

  // 4. Preparar histórico da conversa
  const history = context?.history || []

  // 5. Chamar a IA (com fallback automático para Nemotron se Gemini exceder quota)
  try {
      const aiResponse = await executarAgenteIAComFallback({
      modelo: 'gemini-3.5-flash',
      temperatura: 0.3,
      systemPrompt,
      historico: history,
      mensagemAtual: message,
      schemaJson: {
        type: 'object',
        properties: {
          response: { type: 'string' },
          actions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ['show_menu', 'show_hours', 'transfer_human', 'create_order', 'none'] },
                label: { type: 'string' },
                data: { type: 'object' },
              },
              required: ['type'],
            },
          },
          metadata: {
            type: 'object',
            properties: {
              handoff: { type: 'boolean' },
              handoffReason: { type: 'string' },
              confidence: { type: 'number' },
              tokensUsed: { type: 'number' },
            },
          },
        },
        required: ['response'],
      },
    })

    // 6. Validar resposta da IA
    const responseValidation = agentResponseSchema.safeParse(aiResponse)
    if (!responseValidation.success) {
      console.error('Resposta da IA inválida:', aiResponse)
      // Fallback para resposta simples
      return {
        success: true,
        response: aiResponse.response || 'Desculpe, não consegui processar sua mensagem. Pode repetir?',
        actions: [],
        metadata: { handoff: false, confidence: 0.5 },
      }
    }

    return {
      success: true,
      ...responseValidation.data,
    }
  } catch (error) {
    console.error('Erro ao chamar IA:', error)
    throw new AppError(
      'Erro ao processar mensagem com IA. Tente novamente.',
      'IA_PROCESSING_ERROR',
      'service:ia:agent',
      error,
      500
    )
  }
}

/**
 * Verifica rapidamente se está aberto (para validações rápidas)
 */
export async function checkBusinessStatus(supabase, adminId) {
  const businessHours = await getBusinessHoursForAgent(supabase, adminId)
  return isBusinessOpen(businessHours)
}

/**
 * Busca apenas o cardápio formatado (para comandos rápidos)
 */
export async function getFormattedMenu(supabase, adminId) {
  const cardapio = await getCardapioForAgent(supabase, adminId)
  return formatCardapioForPrompt(cardapio)
}

/**
 * Busca apenas horários formatados (para comandos rápidos)
 */
export async function getFormattedHours(supabase, adminId) {
  const businessHours = await getBusinessHoursForAgent(supabase, adminId)
  return formatBusinessHoursForPrompt(businessHours)
}

// Re-exportar funções do repository para uso direto se necessário
export { 
  getCardapioForAgent, 
  getBusinessHoursForAgent, 
  getCompanyForAgent,
  isBusinessOpen,
  formatBusinessHoursForPrompt,
  formatCardapioForPrompt,
  getAgentContext 
} from '@/modules/ia/repository/agentRepository'