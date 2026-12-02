import { z } from 'zod'

const cardapioItemFields = {
  categoryId: z.string().uuid().nullable(),
  name: z.string().trim().min(1, 'Informe o nome do item.').max(160),
  description: z.string().max(5000).nullable(),
  imagePath: z.string().max(500).nullable(),
  status: z.enum(['available', 'unavailable', 'archived']),
  zIndex: z.number().int().min(-100000).max(100000),
  displayOrder: z.number().int().min(0).max(1000000),
}

export const createCardapioItemSchema = z.object({
  ...cardapioItemFields,
  productPrompt: z.string().max(5000).optional().default(''),
})

export const updateCardapioItemSchema = z
  .object({
    ...Object.fromEntries(
      Object.entries(cardapioItemFields).map(([key, schema]) => [key, schema.optional()])
    ),
    productPrompt: z.string().max(5000).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  })

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome da categoria.').max(80),
  description: z.string().trim().max(300).nullable().optional().default(null),
})

export const cardapioListQuerySchema = z.object({
  search: z.string().trim().max(100).default(''),
  status: z.enum(['all', 'available', 'unavailable', 'archived']).default('all'),
  categoryId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
})

export const cardapioItemIdSchema = z.string().uuid()

export const discardCardapioItemImageSchema = z.object({
  imagePath: z.string().min(1).max(500),
})
