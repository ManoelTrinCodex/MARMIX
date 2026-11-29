import 'server-only';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

/**
 * Função genérica para executar chamadas ao Gemini com saída estruturada em JSON.
 */
export async function executarAgenteIA({
  modelo = 'gemini-3.5-flash',
  temperatura = 0.2,
  systemPrompt,
  historico = [],
  mensagemAtual,
  schemaJson = null,
}) {
  if (!systemPrompt || !mensagemAtual) {
    throw new Error('systemPrompt e mensagemAtual são obrigatórios para chamar a IA.');
  }

  // 1. Converte o histórico do Redis [{ role, content }] para o padrão do Gemini
  const contents = [
    ...historico.map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    })),
    {
      role: 'user',
      parts: [{ text: mensagemAtual }],
    },
  ];

  // 2. Monta as configurações dinâmicas da requisição
  const config = {
    systemInstruction: systemPrompt,
    temperature: temperatura,
    responseMimeType: 'application/json',
  };

  // Se um schema estruturado for passado, o Gemini garante 100% os tipos e chaves
  if (schemaJson) {
    config.responseSchema = schemaJson;
  }

  // 3. Executa a chamada
  const response = await ai.models.generateContent({
    model: modelo,
    contents,
    config,
  });

  // 4. Faz o parse seguro do texto JSON retornado
  try {
    return JSON.parse(response.text);
  } catch (erro) {
    console.error('Falha ao converter resposta da IA para JSON:', response.text);
    throw new Error('A IA retornou uma resposta fora do formato JSON esperado.');
  }
}
