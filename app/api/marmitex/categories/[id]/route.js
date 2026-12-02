import { NextResponse } from 'next/server'
import { z } from 'zod'
import { updateProductCategory, deleteProductCategory } from '@/modules/marmitex/cardapio/repository/productRepository'
import { requireProductAdmin } from '@/modules/marmitex/cardapio/services/productAccess'
import {
  productErrorResponse,
  readJsonBody,
  validationError,
} from '@/modules/marmitex/cardapio/services/productHttp'

const updateCategorySchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome da categoria.').max(80),
  description: z.string().trim().max(300).nullable().optional().default(null),
})

const categoryIdSchema = z.string().uuid()

export async function PATCH(request, { params }) {
  try {
    const { supabase, adminId } = await requireProductAdmin()
    const { id } = await params

    const idValidation = categoryIdSchema.safeParse(id)
    if (!idValidation.success) {
      return NextResponse.json(
        { success: false, error: { message: 'ID da categoria inválido.', code: 'INVALID_CATEGORY_ID' } },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const validation = updateCategorySchema.safeParse(await readJsonBody(request))
    if (!validation.success) throw validationError(validation)

    const category = await updateProductCategory(supabase, adminId, id, validation.data)

    return NextResponse.json(
      { success: true, data: { category } },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return productErrorResponse(error)
  }
}

export async function DELETE(request, { params }) {
  try {
    const { supabase, adminId } = await requireProductAdmin()
    const { id } = await params

    const idValidation = categoryIdSchema.safeParse(id)
    if (!idValidation.success) {
      return NextResponse.json(
        { success: false, error: { message: 'ID da categoria inválido.', code: 'INVALID_CATEGORY_ID' } },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    await deleteProductCategory(supabase, adminId, id)

    return NextResponse.json(
      { success: true, data: { message: 'Categoria excluída com sucesso.' } },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return productErrorResponse(error)
  }
}