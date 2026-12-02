import 'server-only';

/**
 * Integração direta com NVIDIA Nemotron 3 Ultra via API NVIDIA
 * Usado como fallback quando Gemini excede quota (erro 429/503) ou outros erros
 * Modelo: nvidia/nemotron-3-ultra-550b-a55b
 * Docs: https://build.nvidia.com/nvidia/nemotron-3-ultra
 */
const NVIDIA_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const NVIDIA_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b';

/**
 * Verifica se o erro é de quota/rate limit do Gemini (429, 503) ou erro temporário
 */
export function isGeminiRetryableError(error) {
  if (!error) return false;
  const message = error.message || error.toString();
  return (
    message.includes('429') ||
    message.includes('503') ||
    message.includes('UNAVAILABLE') ||
    message.includes('high demand') ||
    message.includes('quota') ||
    message.includes('rate limit') ||
    message.includes('RESOURCE_EXHAUSTED') ||
    message.includes('timeout') ||
    message.includes('ECONNRESET') ||
    message.includes('ETIMEDOUT')
  );
}

/**
 * Executa chamada direta ao NVIDIA Nemotron 3 Ultra
 * Compatível com a mesma interface do Gemini (systemPrompt, historico, schemaJson)
 */
export async function executarNemotronIA({
  modelo = NVIDIA_MODEL,
  temperatura = 0.3,
  systemPrompt,
  historico = [],
  mensagemAtual,
  schemaJson = null,
}) {
  if (!NVIDIA_API_KEY) {
    throw new Error('NVIDIA_API_KEY não configurada no ambiente (.env.local)');
  }

  if (!systemPrompt || !mensagemAtual) {
    throw new Error('systemPrompt e mensagemAtual são obrigatórios para chamar a IA.');
  }

  // 1. Converte histórico para formato OpenAI (compatível com NVIDIA API)
  const messages = [
    { role: 'system', content: systemPrompt },
    ...historico.map((msg) => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content,
    })),
    { role: 'user', content: mensagemAtual },
  ];

  // 2. Monta payload para NVIDIA API (formato OpenAI compatível)
  const payload = {
    model: modelo,
    messages,
    temperature: temperatura,
    top_p: 0.95,
    max_tokens: 4096,
    response_format: { type: 'json_object' },
  };

  // Se schemaJson fornecido, usa structured output
  if (schemaJson) {
    payload.response_format = {
      type: 'json_schema',
      json_schema: {
        name: 'agent_response',
        strict: true,
        schema: schemaJson,
      },
    };
  }

  // 3. Executa a chamada com timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 90000); // 90s timeout (modelo maior)

  try {
    const response = await fetch(NVIDIA_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${NVIDIA_API_KEY}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText };
      }
      
      const errorMessage = errorData.error?.message || errorData.message || `HTTP ${response.status}`;
      throw new Error(`NVIDIA Nemotron erro ${response.status}: ${errorMessage}`);
    }

    const data = await response.json();
    
    // 4. Extrai resposta (formato OpenAI)
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Resposta vazia do Nemotron');
    }

    // 5. Parse JSON seguro
    try {
      return JSON.parse(content);
    } catch (parseError) {
      console.error('[NVIDIA] Falha ao parsear JSON:', content.substring(0, 500));
      throw new Error('Nemotron retornou resposta fora do formato JSON esperado.');
    }
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Timeout ao chamar Nemotron (90s)');
    }
    throw error;
  }
}

/**
 * Função unificada: tenta Gemini primeiro, cai para Nemotron se erro retryable
 * Mantém o fluxo da resposta sem perder contexto
 */
export async function executarAgenteIAComFallback({
  modelo = 'gemini-3.5-flash',
  temperatura = 0.2,
  systemPrompt,
  historico = [],
  mensagemAtual,
  schemaJson = null,
}) {
  // 1. Tenta Gemini primeiro
  try {
    const { executarAgenteIA } = await import('./gemini.js');
    return await executarAgenteIA({
      modelo,
      temperatura,
      systemPrompt,
      historico,
      mensagemAtual,
      schemaJson,
    });
  } catch (geminiError) {
    console.warn('[IA FALLBACK] Gemini falhou:', geminiError.message);
    
    // 2. Se for erro retryable (quota, timeout, rede), tenta Nemotron
    if (isGeminiRetryableError(geminiError)) {
      console.log('[IA FALLBACK] Detectado erro retryable no Gemini → tentando NVIDIA Nemotron...');
      try {
        const result = await executarNemotronIA({
          modelo: NVIDIA_MODEL,
          temperatura,
          systemPrompt,
          historico,
          mensagemAtual,
          schemaJson,
        });
        console.log('[IA FALLBACK] ✅ Nemotron respondeu com sucesso');
        return result;
      } catch (nemotronError) {
        console.error('[IA FALLBACK] ❌ Nemotron também falhou:', nemotronError.message);
        // Lança erro combinado preservando ambos
        throw new Error(`Gemini: ${geminiError.message} | Nemotron: ${nemotronError.message}`);
      }
    }
    
    // 3. Se não for erro retryable, propaga erro original
    throw geminiError;
  }
}