import { NextResponse } from 'next/server'
import { createCategorySchema } from '@/modules/products/schemas/productSchemas'
import { createProductCategory } from '@/modules/products/repository/productRepository'
import { requireProductAdmin } from '@/modules/products/services/productAccess'
import {
  productErrorResponse,
  readJsonBody,
  validationError,
} from '@/modules/products/services/productHttp'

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
