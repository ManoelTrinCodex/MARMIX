import { AppError } from '@/libs/errors/AppError'
import {
  createProduct,
  saveProductPrompt,
  updateProduct,
} from '../repository/productRepository'

export function assertProductImagePath(imagePath, adminId) {
  if (imagePath === null || imagePath === undefined) return

  const [ownerId, folder, fileName, ...extraSegments] = imagePath.split('/')
  const validFileName = /^[A-Za-z0-9_-]+\.(?:jpe?g|png|webp)$/i.test(fileName || '')

  if (
    ownerId !== adminId ||
    folder !== 'products' ||
    !validFileName ||
    extraSegments.length > 0
  ) {
    throw new AppError(
      'O caminho da imagem do produto é inválido.',
      'INVALID_PRODUCT_IMAGE_PATH',
      'api:products',
      null,
      400
    )
  }
}

async function persistPrompt({ supabase, adminId, userId, productId, content }) {
  try {
    await saveProductPrompt(supabase, { adminId, productId, userId, content })
  } catch (error) {
    throw new AppError(
      'O produto foi salvo, mas as instruções específicas não foram atualizadas. Tente salvar novamente.',
      'PRODUCT_PROMPT_SAVE_FAILED',
      'api:products',
      { productId, cause: error?.message },
      500
    )
  }
}

export async function createProductWithPrompt({
  supabase,
  adminId,
  userId,
  payload,
}) {
  assertProductImagePath(payload.imagePath, adminId)
  const product = await createProduct(supabase, adminId, payload)

  await persistPrompt({
    supabase,
    adminId,
    userId,
    productId: product.id,
    content: payload.productPrompt,
  })

  return product
}

export async function updateProductWithPrompt({
  supabase,
  adminId,
  userId,
  productId,
  payload,
}) {
  if (Object.prototype.hasOwnProperty.call(payload, 'imagePath')) {
    assertProductImagePath(payload.imagePath, adminId)
  }

  const result = await updateProduct(supabase, adminId, productId, payload)
  if (!result) return null

  if (Object.prototype.hasOwnProperty.call(payload, 'productPrompt')) {
    await persistPrompt({
      supabase,
      adminId,
      userId,
      productId,
      content: payload.productPrompt,
    })
  }

  return result
}
