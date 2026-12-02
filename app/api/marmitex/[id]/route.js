import { NextResponse } from 'next/server'
import { requireProductAdmin } from '@/modules/marmitex/cardapio/services/productAccess'
import {
  cardapioItemIdSchema,
  updateCardapioItemSchema,
} from '@/modules/marmitex/cardapio/schemas/productSchemas'
import {
  deleteCardapioItem,
  getCardapioItemDetails,
  updateCardapioItem,
} from '@/modules/marmitex/cardapio/repository/productRepository'
import {
  productErrorResponse,
  readJsonBody,
  validationError,
} from '@/modules/marmitex/cardapio/services/productHttp'

export async function GET(_request, { params }) {
  try {
    const { supabase, adminId } = await requireProductAdmin()
    const { id } = await params
    const idValidation = cardapioItemIdSchema.safeParse(id)
    if (!idValidation.success) throw validationError(idValidation)
    const data = await getCardapioItemDetails(supabase, adminId, id)

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'CARDAPIO_ITEM_NOT_FOUND', message: 'Item do cardápio não encontrado.' },
        },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return productErrorResponse(error)
  }
}

export async function PATCH(request, { params }) {
  try {
    const { supabase, user, adminId } = await requireProductAdmin()
    const { id } = await params
    const idValidation = cardapioItemIdSchema.safeParse(id)
    if (!idValidation.success) throw validationError(idValidation)
    const validation = updateCardapioItemSchema.safeParse(await readJsonBody(request))
    if (!validation.success) throw validationError(validation)

    const result = await updateCardapioItem(supabase, adminId, id, validation.data)

    if (!result) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'CARDAPIO_ITEM_NOT_FOUND', message: 'Item do cardápio não encontrado.' },
        },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    return NextResponse.json(
      { success: true, data: result },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return productErrorResponse(error)
  }
}

export async function DELETE(request, { params }) {
  try {
    const { supabase, adminId } = await requireProductAdmin()
    const { id } = await params
    const idValidation = cardapioItemIdSchema.safeParse(id)
    if (!idValidation.success) throw validationError(idValidation)

    const item = await deleteCardapioItem(supabase, adminId, id)
    if (!item) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'CARDAPIO_ITEM_NOT_FOUND', message: 'Item do cardápio não encontrado.' },
        },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    return NextResponse.json(
      { success: true, data: { item, warnings: [] } },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return productErrorResponse(error)
  }
}
