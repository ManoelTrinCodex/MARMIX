import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres'),
})

// Novo schema de cadastro com validação de força de senha
// Role é definido automaticamente como 'user' no backend - admin deve ser atribuído manualmente
export const registerSchema = z.object({
  name: z.string().min(10, 'O nome deve ter pelo menos 10 caracteres'),
  phone: z
    .string()
    .regex(/^\(\d{2}\)\s\d{5}-\d{4}$/, 'Telefone inválido. O formato deve ser (00) 00000-0000'),
  email: z.string().email('E-mail inválido'),
  password: z
    .string()
    .min(8, 'A senha deve ter pelo menos 8 caracteres')
    .regex(/[A-Z]/, 'A senha deve conter ao menos uma letra maiúscula')
    .regex(/[a-z]/, 'A senha deve conter ao menos uma letra minúscula')
    .regex(/[0-9]/, 'A senha deve conter ao menos um número')
    .regex(/[^A-Za-z0-9]/, 'A senha deve conter ao menos um caractere especial'),
  
  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: "Você precisa aceitar os Termos e Condições." }),
  }),
})



export const forgotPasswordSchema = z.object({
  email: z.string().email('Digite um e-mail válido.'),
})


export const resetPasswordSchema = z.object({
  password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres.'),
  confirmPassword: z.string().min(6, 'A confirmação de senha é obrigatória.'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'As senhas não coincidem.',
  path: ['confirmPassword'],
})
