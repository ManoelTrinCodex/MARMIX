import { z } from 'zod'

const productFields = {
  categoryId: z.string().uuid().nullable(),
  sku: z.string().trim().max(80).nullable(),
  name: z.string().trim().min(1, 'Informe o nome do produto.').max(160),
  description: z.string().max(5000).nullable(),
  imagePath: z.string().max(500).nullable(),
  price: z.number().finite().min(0).max(9999999999.99),
  unitOfMeasure: z.string().trim().min(1).max(30),
  measureValue: z.number().finite().positive().nullable(),
  status: z.enum(['available', 'unavailable', 'archived']),
  trackStock: z.boolean(),
  stockQuantity: z.number().finite().min(0).max(999999999.999),
  zIndex: z.number().int().min(-100000).max(100000),
  displayOrder: z.number().int().min(0).max(1000000),
}

export const createProductSchema = z.object({
  ...productFields,
  productPrompt: z.string().max(5000).optional().default(''),
})

export const updateProductSchema = z
  .object({
    ...Object.fromEntries(
      Object.entries(productFields).map(([key, schema]) => [key, schema.optional()])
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

export const productListQuerySchema = z.object({
  search: z.string().trim().max(100).default(''),
  status: z.enum(['all', 'available', 'unavailable', 'archived']).default('all'),
  categoryId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
})

export const productIdSchema = z.string().uuid()

export const discardProductImageSchema = z.object({
  imagePath: z.string().min(1).max(500),
})
