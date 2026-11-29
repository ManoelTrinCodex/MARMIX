import { AppError } from '@/libs/errors/AppError'
import { discardCompanyImage } from '../repository/companyRepository'

export function assertCompanyImagePath(imagePath, adminId) {
  const fileName = imagePath.split('/').pop() || ''
  const expectedPrefix = `${adminId}/company/`
  const validFileName = /^[A-Za-z0-9_-]+\.(?:jpe?g|png|webp)$/i.test(fileName)

  if (
    !imagePath.startsWith(expectedPrefix) ||
    imagePath.slice(expectedPrefix.length).includes('/') ||
    !validFileName
  ) {
    throw new AppError(
      'O caminho do logo da empresa é inválido.',
      'INVALID_COMPANY_IMAGE_PATH',
      'api:settings:company',
      null,
      400
    )
  }
}

export async function discardTemporaryCompanyImage({
  supabase,
  adminId,
  imagePath,
}) {
  assertCompanyImagePath(imagePath, adminId)
  return discardCompanyImage(supabase, adminId, imagePath)
}
