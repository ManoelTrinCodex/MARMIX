import { NextResponse } from 'next/server'
import { discardCardapioItemImageSchema } from '@/modules/marmitex/cardapio/schemas/productSchemas'
import { discardCardapioItemImage } from '@/modules/marmitex/cardapio/repository/productRepository'
import { requireProductAdmin } from '@/modules/marmitex/cardapio/services/productAccess'
import { assertCardapioItemImagePath } from '@/modules/marmitex/cardapio/services/productService'
import {
  productErrorResponse,
  readJsonBody,
  validationError,
} from '@/modules/marmitex/cardapio/services/productHttp'

export async function DELETE(request) {
  try {
    const { supabase, adminId } = await requireProductAdmin()
    const validation = discardCardapioImageSchema.safeParse(await readJsonBody(request))
    if (!validation.success) throw validationError(validation)

    assertCardapioItemImagePath(validation.data.imagePath, adminId)
    const result = await discardCardapioImage(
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
