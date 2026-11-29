import { NextResponse } from 'next/server'
import { AppError } from '@/libs/errors/AppError'
import { weeklyBusinessHoursSchema } from '@/modules/settings/businessHours/schemas/businessHoursSchemas'
import {
  getWeeklyBusinessHours,
  replaceWeeklyBusinessHours,
} from '@/modules/settings/businessHours/repository/businessHoursRepository'
import { requireSettingsAdmin } from '@/modules/settings/businessHours/services/businessHoursAccess'
import {
  businessHoursErrorResponse,
  businessHoursValidationError,
  readBusinessHoursBody,
} from '@/modules/settings/businessHours/services/businessHoursHttp'

export async function GET() {
  try {
    const { supabase, adminId } = await requireSettingsAdmin()
    const data = await getWeeklyBusinessHours(supabase, adminId)

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return businessHoursErrorResponse(error)
  }
}

export async function PUT(request) {
  try {
    const { supabase, adminId } = await requireSettingsAdmin()
    const validation = weeklyBusinessHoursSchema.safeParse(
      await readBusinessHoursBody(request)
    )

    if (!validation.success) {
      throw businessHoursValidationError(validation)
    }

    // Use default timezone if not provided
    const timezone = validation.data.timezone || 'America/Sao_Paulo'

    try {
      new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
      }).format(new Date())
    } catch {
      throw new AppError(
        'Informe um fuso horário IANA válido, como America/Sao_Paulo.',
        'INVALID_TIMEZONE',
        'api:settings:business-hours',
        null,
        400
      )
    }

    const data = await replaceWeeklyBusinessHours(supabase, {
      ...validation.data,
      timezone,
      adminId,
    })

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return businessHoursErrorResponse(error)
  }
}
