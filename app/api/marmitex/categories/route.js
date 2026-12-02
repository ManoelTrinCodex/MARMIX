import { NextResponse } from 'next/server'
import { createCategorySchema } from '@/modules/marmitex/cardapio/schemas/productSchemas'
import { createProductCategory } from '@/modules/marmitex/cardapio/repository/productRepository'
import { requireProductAdmin } from '@/modules/marmitex/cardapio/services/productAccess'
import {
  productErrorResponse,
  readJsonBody,
  validationError,
} from '@/modules/marmitex/cardapio/services/productHttp'

export async function POST(request) {
  try {
    const { supabase, adminId } = await requireProductAdmin()
    const validation = createCategorySchema.safeParse(await readJsonBody(request))
    if (!validation.success) throw validationError(validation)

    const category = await createProductCategory(
      supabase,
      adminId,
      validation.data
    )

    return NextResponse.json(
      { success: true, data: { category } },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return productErrorResponse(error)
  }
}
