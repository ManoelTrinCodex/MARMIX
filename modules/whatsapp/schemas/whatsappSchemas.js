import { z } from 'zod'

// Valida e padroniza o telefone antes de qualquer operação de persistência.
const phoneNumberSchema = z
  .string()
  .trim()
  .min(1, 'Informe o número que será conectado.')
  .refine(
    (value) => value.startsWith('+'),
    'Comece pelo sinal + e inclua o código do país.'
  )
  // Evita letras e símbolos fora dos formatos telefônicos comuns.
  .refine(
    (value) => /^[+\d\s().-]+$/.test(value),
    'O número contém caracteres inválidos.'
  )
  .transform((value) => `+${value.replace(/\D/g, '')}`)
  .pipe(
    // Exige E.164: sinal +, código do país e até 15 dígitos no total.
    z
      .string()
      .regex(
        /^\+[1-9]\d{9,14}$/,
        'Use o formato internacional com código do país. Exemplo: +55 11 99999-9999.'
      )
  )

// Contrato do corpo aceito pela API ao cadastrar ou reconectar um número.
export const saveWhatsAppPhoneSchema = z.object({
  phoneNumber: phoneNumberSchema,
})
