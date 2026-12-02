import 'server-only'

const CATALOG_BUCKET = 'trin-agent-catalog'
const CARDAPIO_COLUMNS =
  'id, admin_id, category_id, name, description, image_path, status, z_index, display_order, product_prompt, created_at, updated_at'

function withImageUrl(supabase, item) {
  if (!item?.image_path) return { ...item, image_url: null }

  const { data } = supabase.storage
    .from(CATALOG_BUCKET)
    .getPublicUrl(item.image_path)

  return { ...item, image_url: data?.publicUrl || null }
}

function escapeLikeValue(value) {
  return value.replace(/[\\%_]/g, '\\$&')
}

function throwIfError(error) {
  if (error) throw error
}

function mapCardapioFields(payload) {
  const fieldMap = {
    categoryId: 'category_id',
    name: 'name',
    description: 'description',
    imagePath: 'image_path',
    status: 'status',
    zIndex: 'z_index',
    displayOrder: 'display_order',
    productPrompt: 'product_prompt',
  }

  return Object.fromEntries(
    Object.entries(fieldMap)
      .filter(([key]) => Object.prototype.hasOwnProperty.call(payload, key))
      .map(([key, column]) => [column, payload[key]])
  )
}

async function getCardapioItemOrThrow(supabase, adminId, itemId) {
  const { data, error } = await supabase
    .from('marmitex_items')
    .select(CARDAPIO_COLUMNS)
    .eq('admin_id', adminId)
    .eq('id', itemId)
    .maybeSingle()

  throwIfError(error)
  return data
}

async function removeImageIfUnused(supabase, adminId, imagePath) {
  const { data: reference, error: referenceError } = await supabase
    .from('marmitex_items')
    .select('id')
    .eq('admin_id', adminId)
    .eq('image_path', imagePath)
    .limit(1)
    .maybeSingle()

  throwIfError(referenceError)
  if (reference) return { deleted: false, referenced: true }

  const { error: storageError } = await supabase.storage
    .from(CATALOG_BUCKET)
    .remove([imagePath])
  throwIfError(storageError)

  return { deleted: true, referenced: false }
}

export async function listCardapioItems(
  supabase,
  { adminId, search, status, categoryId, page, pageSize }
) {
  const offset = (page - 1) * pageSize
  let itemsQuery = supabase
    .from('marmitex_items')
    .select(CARDAPIO_COLUMNS, { count: 'exact' })
    .eq('admin_id', adminId)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false })
    .range(offset, offset + pageSize - 1)

  if (search) {
    itemsQuery = itemsQuery.ilike('name', `%${escapeLikeValue(search)}%`)
  }
  if (status !== 'all') itemsQuery = itemsQuery.eq('status', status)
  if (categoryId) itemsQuery = itemsQuery.eq('category_id', categoryId)

  const countQuery = (filters = []) => {
    let query = supabase
      .from('marmitex_items')
      .select('id', { count: 'exact', head: true })
      .eq('admin_id', adminId)

    for (const [column, value] of filters) query = query.eq(column, value)
    return query
  }

  const [
    itemsResult,
    categoriesResult,
    totalResult,
    availableResult,
  ] = await Promise.all([
    itemsQuery,
    supabase
          .from('categories')
      .select('id, name, description, is_active')
      .eq('admin_id', adminId)
      .order('name', { ascending: true }),
    countQuery(),
    countQuery([['status', 'available']]),
  ])

  for (const result of [
    itemsResult,
    categoriesResult,
    totalResult,
    availableResult,
  ]) {
    throwIfError(result.error)
  }

  const categoryNames = new Map(
    (categoriesResult.data || []).map((category) => [category.id, category.name])
  )

  return {
    items: (itemsResult.data || []).map((item) => ({
      ...withImageUrl(supabase, item),
      category_name: categoryNames.get(item.category_id) || null,
    })),
    categories: categoriesResult.data || [],
    pagination: {
      page,
      pageSize,
      total: itemsResult.count || 0,
      totalPages: Math.max(1, Math.ceil((itemsResult.count || 0) / pageSize)),
    },
    summary: {
      total: totalResult.count || 0,
      available: availableResult.count || 0,
    },
  }
}

export async function getCardapioItemDetails(supabase, adminId, itemId) {
  const item = await getCardapioItemOrThrow(supabase, adminId, itemId)
  if (!item) return null

  return {
    item: withImageUrl(supabase, item),
    productPrompt: item.product_prompt || '',
  }
}

export async function createCardapioItem(supabase, adminId, payload) {
  const { data, error } = await supabase
    .from('marmitex_items')
    .insert({ admin_id: adminId, ...mapCardapioFields(payload) })
    .select(CARDAPIO_COLUMNS)
    .single()

  throwIfError(error)
  return withImageUrl(supabase, data)
}

export async function updateCardapioItem(supabase, adminId, itemId, payload) {
  const existing = await getCardapioItemOrThrow(supabase, adminId, itemId)
  if (!existing) return null

  const updates = mapCardapioFields(payload)
  if (Object.keys(updates).length === 0) return withImageUrl(supabase, existing)

  const { data, error } = await supabase
    .from('marmitex_items')
    .update(updates)
    .eq('admin_id', adminId)
    .eq('id', itemId)
    .select(CARDAPIO_COLUMNS)
    .single()

  throwIfError(error)

  const warnings = []
  if (existing.image_path && existing.image_path !== data.image_path) {
    try {
      await removeImageIfUnused(supabase, adminId, existing.image_path)
    } catch (storageError) {
      console.error('Não foi possível remover a imagem substituída do catálogo.', storageError)
      warnings.push('O item foi salvo, mas a imagem anterior não pôde ser removida.')
    }
  }

  return { item: withImageUrl(supabase, data), warnings }
}

export async function createProductCategory(supabase, adminId, payload) {
  const { data, error } = await supabase
    .from('categories')
    .insert({
      admin_id: adminId,
      name: payload.name,
      description: payload.description,
    })
    .select('id, name, description, is_active')
    .single()

  throwIfError(error)
  return data
}

export async function discardCardapioItemImage(supabase, adminId, imagePath) {
  return removeImageIfUnused(supabase, adminId, imagePath)
}

export async function deleteCardapioItem(supabase, adminId, itemId) {
  const { data, error } = await supabase
    .from('marmitex_items')
    .delete()
    .eq('admin_id', adminId)
    .eq('id', itemId)
    .select(CARDAPIO_COLUMNS)
    .maybeSingle()

  throwIfError(error)
  return data ? withImageUrl(supabase, data) : null
}

export async function updateProductCategory(supabase, adminId, categoryId, payload) {
  const { data, error } = await supabase
    .from('categories')
    .update({
      name: payload.name,
      description: payload.description,
    })
    .eq('admin_id', adminId)
    .eq('id', categoryId)
    .select('id, name, description, is_active')
    .single()

  throwIfError(error)
  return data
}

export async function deleteProductCategory(supabase, adminId, categoryId) {
  // First, check if there are items using this category
  const { data: items, error: itemsError } = await supabase
    .from('marmitex_items')
    .select('id')
    .eq('admin_id', adminId)
    .eq('category_id', categoryId)
    .limit(1)

  throwIfError(itemsError)

  // If there are items, set their category_id to null
  if (items && items.length > 0) {
    const { error: updateError } = await supabase
      .from('marmitex_items')
      .update({ category_id: null })
      .eq('admin_id', adminId)
      .eq('category_id', categoryId)

    throwIfError(updateError)
  }

  // Now delete the category
  const { error } = await supabase
      .from('categories')
    .delete()
    .eq('admin_id', adminId)
    .eq('id', categoryId)

  throwIfError(error)
}
