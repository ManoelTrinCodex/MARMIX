import { NextResponse } from 'next/server'
import { requireProductAdmin } from '@/modules/products/services/productAccess'
import {
  createProductSchema,
  productListQuerySchema,
} from '@/modules/products/schemas/productSchemas'
import {
  listProducts,
} from '@/modules/products/repository/productRepository'
import { createProductWithPrompt } from '@/modules/products/services/productService'
import {
  productErrorResponse,
  readJsonBody,
  validationError,
} from '@/modules/products/services/productHttp'

export async function GET(request) {
  try {
    const { supabase, adminId } = await requireProductAdmin()
    const queryParams = Object.fromEntries(new URL(request.url).searchParams)
    const validation = productListQuerySchema.safeParse(queryParams)
    if (!validation.success) throw validationError(validation)

    const data = await listProducts(supabase, { adminId, ...validation.data })
    return NextResponse.json(
      { success: true, data: { ...data, adminId } },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return productErrorResponse(error)
  }
}

export async function POST(request) {
  try {
    const { supabase, user, adminId } = await requireProductAdmin()
    const validation = createProductSchema.safeParse(await readJsonBody(request))
    if (!validation.success) throw validationError(validation)

    const product = await createProductWithPrompt({
      supabase,
      adminId,
      userId: user.id,
      payload: validation.data,
    })

    return NextResponse.json(
      { success: true, data: { product, warnings: [] } },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return productErrorResponse(error)
  }
}
