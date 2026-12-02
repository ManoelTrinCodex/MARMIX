import { AppError } from '@/libs/errors/AppError'
import {
  createCardapioItem,
  updateCardapioItem,
} from '../repository/productRepository'

export function assertCardapioItemImagePath(imagePath, adminId) {
  if (imagePath === null || imagePath === undefined) return

  const [ownerId, folder, fileName, ...extraSegments] = imagePath.split('/')
  const validFileName = /^[A-Za-z0-9_-]+\.(?:jpe?g|png|webp)$/i.test(fileName || '')

  if (
    ownerId !== adminId ||
    folder !== 'marmitex' ||
    !validFileName ||
    extraSegments.length > 0
  ) {
    throw new AppError(
      'O caminho da imagem do item é inválido.',
      'INVALID_CARDAPIO_IMAGE_PATH',
      'api:marmitex',
      null,
      400
    )
  }
}

export async function createCardapioItemWithPrompt({
  supabase,
  adminId,
  userId,
  payload,
}) {
  assertCardapioItemImagePath(payload.imagePath, adminId)
  const item = await createCardapioItem(supabase, adminId, payload)
  return item
}

export async function updateCardapioItemWithPrompt({
  supabase,
  adminId,
  userId,
  productId,
  payload,
}) {
  if (Object.prototype.hasOwnProperty.call(payload, 'imagePath')) {
    assertCardapioItemImagePath(payload.imagePath, adminId)
  }

  const result = await updateCardapioItem(supabase, adminId, productId, payload)
  return result
}
