import { NextResponse } from 'next/server'
import { requireProductAdmin } from '@/modules/products/services/productAccess'
import {
  productIdSchema,
  updateProductSchema,
} from '@/modules/products/schemas/productSchemas'
import {
  archiveProduct,
  deleteProduct,
  getProductDetails,
} from '@/modules/products/repository/productRepository'
import { updateProductWithPrompt } from '@/modules/products/services/productService'
import {
  productErrorResponse,
  readJsonBody,
  validationError,
} from '@/modules/products/services/productHttp'

export async function GET(_request, { params }) {
  try {
    const { supabase, adminId } = await requireProductAdmin()
    const { id } = await params
    const idValidation = productIdSchema.safeParse(id)
    if (!idValidation.success) throw validationError(idValidation)
    const data = await getProductDetails(supabase, adminId, id)

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'PRODUCT_NOT_FOUND', message: 'Produto não encontrado.' },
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
    const idValidation = productIdSchema.safeParse(id)
    if (!idValidation.success) throw validationError(idValidation)
    const validation = updateProductSchema.safeParse(await readJsonBody(request))
    if (!validation.success) throw validationError(validation)

    if (
      Object.keys(validation.data).length === 1 &&
      validation.data.status === 'archived'
    ) {
      const product = await archiveProduct(supabase, adminId, id)
      if (!product) {
        return NextResponse.json(
          {
            success: false,
            error: { code: 'PRODUCT_NOT_FOUND', message: 'Produto não encontrado.' },
          },
          { status: 404, headers: { 'Cache-Control': 'no-store' } }
        )
      }

      return NextResponse.json(
        { success: true, data: { product, warnings: [] } },
        { headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const result = await updateProductWithPrompt({
      supabase,
      adminId,
      userId: user.id,
      productId: id,
      payload: validation.data,
    })

    if (!result) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'PRODUCT_NOT_FOUND', message: 'Produto não encontrado.' },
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
    const idValidation = productIdSchema.safeParse(id)
    if (!idValidation.success) throw validationError(idValidation)

    const product = await deleteProduct(supabase, adminId, id)
    if (!product) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'PRODUCT_NOT_FOUND', message: 'Produto não encontrado.' },
        },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    return NextResponse.json(
      { success: true, data: { product, warnings: [] } },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return productErrorResponse(error)
  }
}
