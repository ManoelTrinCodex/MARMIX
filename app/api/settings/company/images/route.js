import { NextResponse } from 'next/server'
import { companyImagePathSchema } from '@/modules/company/schemas/companySchemas'
import { requireSettingsAdmin } from '@/modules/settings/businessHours/services/businessHoursAccess'
import {
  companyErrorResponse,
  companyValidationError,
  readCompanyJsonBody,
} from '@/modules/company/services/companyHttp'
import { discardTemporaryCompanyImage } from '@/modules/company/services/companyService'

export async function DELETE(request) {
  try {
    const { supabase, adminId } = await requireSettingsAdmin()
    const validation = companyImagePathSchema.safeParse(
      await readCompanyJsonBody(request)
    )
    if (!validation.success) throw companyValidationError(validation)

    const result = await discardTemporaryCompanyImage({
      supabase,
      adminId,
      imagePath: validation.data.imagePath,
    })

    return NextResponse.json(
      { success: true, data: result },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return companyErrorResponse(error)
  }
}
