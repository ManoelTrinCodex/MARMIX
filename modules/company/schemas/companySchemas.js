import { z } from 'zod'

const optionalText = (max) =>
  z.string().trim().max(max).transform((value) => value || null)

const optionalUrl = (label) =>
  z
    .string()
    .trim()
    .max(2048)
    .refine((value) => !value || z.url().safeParse(value).success, {
      message: `Informe uma URL válida para ${label}.`,
    })
    .transform((value) => value || null)

export const companyProfileSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome da empresa.').max(160),
  trade_name: optionalText(160),
  cnpj: z
    .string()
    .trim()
    .transform((value) => value.replace(/\D/g, ''))
    .refine((value) => !value || value.length === 14, {
      message: 'O CNPJ deve conter 14 dígitos.',
    }),
  email: z
    .string()
    .trim()
    .max(254)
    .refine((value) => !value || z.email().safeParse(value).success, {
      message: 'Informe um endereço de e-mail válido.',
    })
    .transform((value) => value || null),
  phone: optionalText(40),
  website: optionalUrl('o site'),
  logo_path: z.string().trim().max(500).nullable(),
  address: optionalText(240),
  zip_code: optionalText(20),
  city: optionalText(120),
  state: optionalText(120),
  instagram: optionalUrl('o Instagram'),
  facebook: optionalUrl('o Facebook'),
})

export const companyImagePathSchema = z.object({
  imagePath: z.string().trim().min(1).max(500),
})
