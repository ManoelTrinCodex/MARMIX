import { NextResponse } from 'next/server'
import { discardProductImageSchema } from '@/modules/products/schemas/productSchemas'
import { discardProductImage } from '@/modules/products/repository/productRepository'
import { requireProductAdmin } from '@/modules/products/services/productAccess'
import { assertProductImagePath } from '@/modules/products/services/productService'
import {
  productErrorResponse,
  readJsonBody,
  validationError,
} from '@/modules/products/services/productHttp'

export async function DELETE(request) {
  try {
    const { supabase, adminId } = await requireProductAdmin()
    const validation = discardProductImageSchema.safeParse(await readJsonBody(request))
    if (!validation.success) throw validationError(validation)

    assertProductImagePath(validation.data.imagePath, adminId)
    const result = await discardProductImage(
      supabase,
      adminId,
      validation.data.imagePath
    )

    return NextResponse.json(
      { success: true, data: result },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return productErrorResponse(error)
  }
}
