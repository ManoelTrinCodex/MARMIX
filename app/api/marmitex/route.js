import { NextResponse } from 'next/server'
import { requireProductAdmin } from '@/modules/marmitex/cardapio/services/productAccess'
import {
  createCardapioItemSchema,
  cardapioListQuerySchema,
} from '@/modules/marmitex/cardapio/schemas/productSchemas'
import {
  listCardapioItems,
} from '@/modules/marmitex/cardapio/repository/productRepository'
import { createCardapioItemWithPrompt } from '@/modules/marmitex/cardapio/services/productService'
import {
  productErrorResponse,
  readJsonBody,
  validationError,
} from '@/modules/marmitex/cardapio/services/productHttp'

export async function GET(request) {
  try {
    const { supabase, adminId } = await requireProductAdmin()
    const queryParams = Object.fromEntries(new URL(request.url).searchParams)
    const validation = cardapioListQuerySchema.safeParse(queryParams)
    if (!validation.success) throw validationError(validation)

    const data = await listCardapioItems(supabase, { adminId, ...validation.data })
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
    const validation = createCardapioItemSchema.safeParse(await readJsonBody(request))
    if (!validation.success) throw validationError(validation)

    const item = await createCardapioItemWithPrompt({
      supabase,
      adminId,
      userId: user.id,
      payload: validation.data,
    })

    return NextResponse.json(
      { success: true, data: { item, warnings: [] } },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return productErrorResponse(error)
  }
}
