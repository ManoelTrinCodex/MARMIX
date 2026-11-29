import 'server-only'

const COMPANY_BUCKET = 'trin-agent-catalog'
const COMPANY_COLUMNS =
  'id, admin_id, company_name, legal_name, cnpj, logo_path, email, phone, website_url, social_links, postal_code, street, city, state, created_at, updated_at'

function getPublicImageUrl(supabase, imagePath) {
  if (!imagePath) return ''

  const { data } = supabase.storage
    .from(COMPANY_BUCKET)
    .getPublicUrl(imagePath)

  return data?.publicUrl || ''
}

function toCompanyView(supabase, company) {
  if (!company) return null

  const socialLinks = company.social_links || {}
  return {
    id: company.id,
    admin_id: company.admin_id,
    name: company.company_name,
    trade_name: company.legal_name || '',
    cnpj: company.cnpj || '',
    email: company.email || '',
    phone: company.phone || '',
    website: company.website_url || '',
    logo_path: company.logo_path || null,
    logo_url: getPublicImageUrl(supabase, company.logo_path),
    address: company.street || '',
    zip_code: company.postal_code || '',
    city: company.city || '',
    state: company.state || '',
    instagram: socialLinks.instagram || '',
    facebook: socialLinks.facebook || '',
    created_at: company.created_at,
    updated_at: company.updated_at,
  }
}

function throwIfError(error) {
  if (error) throw error
}

async function getCompanyRecord(supabase, adminId) {
  const { data, error } = await supabase
    .from('company_profiles')
    .select(COMPANY_COLUMNS)
    .eq('admin_id', adminId)
    .maybeSingle()

  throwIfError(error)
  return data
}

async function removeCompanyImageIfUnused(supabase, adminId, imagePath) {
  const [logoResult, bannerResult] = await Promise.all([
    supabase
      .from('company_profiles')
      .select('id')
      .eq('admin_id', adminId)
      .eq('logo_path', imagePath)
      .maybeSingle(),
    supabase
      .from('company_profiles')
      .select('id')
      .eq('admin_id', adminId)
      .eq('banner_path', imagePath)
      .maybeSingle(),
  ])

  throwIfError(logoResult.error)
  throwIfError(bannerResult.error)
  if (logoResult.data || bannerResult.data) {
    return { deleted: false, referenced: true }
  }

  const { error } = await supabase.storage
    .from(COMPANY_BUCKET)
    .remove([imagePath])
  throwIfError(error)

  return { deleted: true, referenced: false }
}

export async function getCompanyProfile(supabase, adminId) {
  return toCompanyView(supabase, await getCompanyRecord(supabase, adminId))
}

export async function saveCompanyProfile(supabase, adminId, payload) {
  const existing = await getCompanyRecord(supabase, adminId)
  const socialLinks = {
    ...(existing?.social_links || {}),
    instagram: payload.instagram,
    facebook: payload.facebook,
  }

  const { data, error } = await supabase
    .from('company_profiles')
    .upsert(
      {
        admin_id: adminId,
        company_name: payload.name,
        legal_name: payload.trade_name,
        cnpj: payload.cnpj || null,
        logo_path: payload.logo_path || null,
        email: payload.email,
        phone: payload.phone,
        website_url: payload.website,
        social_links: socialLinks,
        postal_code: payload.zip_code,
        street: payload.address,
        city: payload.city,
        state: payload.state,
      },
      { onConflict: 'admin_id' }
    )
    .select(COMPANY_COLUMNS)
    .single()

  throwIfError(error)

  const warnings = []
  if (existing?.logo_path && existing.logo_path !== data.logo_path) {
    try {
      await removeCompanyImageIfUnused(supabase, adminId, existing.logo_path)
    } catch (cleanupError) {
      console.error('Não foi possível remover o logo anterior da empresa.', cleanupError)
      warnings.push('Os dados foram salvos, mas o logo anterior não pôde ser removido.')
    }
  }

  return { company: toCompanyView(supabase, data), warnings }
}

export async function discardCompanyImage(supabase, adminId, imagePath) {
  return removeCompanyImageIfUnused(supabase, adminId, imagePath)
}
