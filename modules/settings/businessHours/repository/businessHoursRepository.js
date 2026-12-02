import 'server-only'

export async function getWeeklyBusinessHours(supabase, adminId) {
  const hoursResult = await supabase
    .from('business_hours')
    .select('weekday, opens_at, closes_at')
    .eq('admin_id', adminId)
    .eq('is_enabled', true)
    .order('weekday', { ascending: true })
    .order('opens_at', { ascending: true })

  if (hoursResult.error) throw hoursResult.error

  return {
    timezone: 'America/Sao_Paulo',
    hours: (hoursResult.data || []).map((slot) => ({
      weekday: slot.weekday,
      opens_at: slot.opens_at.slice(0, 5),
      closes_at: slot.closes_at.slice(0, 5),
    })),
  }
}

export async function replaceWeeklyBusinessHours(supabase, payload) {
  const { error } = await supabase.rpc('replace_business_hours', {
    p_hours: payload.hours,
  })

  if (error) throw error
  return getWeeklyBusinessHours(supabase, payload.adminId)
}
