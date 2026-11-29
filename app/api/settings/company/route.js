import { NextResponse } from 'next/server'
import { getCompanyProfile, saveCompanyProfile } from '@/modules/company/repository/companyRepository'
import { companyProfileSchema } from '@/modules/company/schemas/companySchemas'
import { requireSettingsAdmin } from '@/modules/settings/businessHours/services/businessHoursAccess'
import {
  companyErrorResponse,
  companyValidationError,
  readCompanyJsonBody,
} from '@/modules/company/services/companyHttp'
import { assertCompanyImagePath } from '@/modules/company/services/companyService'

export async function GET() {
  try {
    const { supabase, adminId } = await requireSettingsAdmin()
    const company = await getCompanyProfile(supabase, adminId)

    return NextResponse.json(
      { success: true, data: { company, adminId } },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return companyErrorResponse(error)
  }
}

export async function PUT(request) {
  try {
    const { supabase, adminId } = await requireSettingsAdmin()
    const validation = companyProfileSchema.safeParse(
      await readCompanyJsonBody(request)
    )
    if (!validation.success) throw companyValidationError(validation)
    if (validation.data.logo_path) {
      assertCompanyImagePath(validation.data.logo_path, adminId)
    }

    const result = await saveCompanyProfile(supabase, adminId, validation.data)
    return NextResponse.json(
      { success: true, data: { ...result, adminId } },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return companyErrorResponse(error)
  }
}
