import 'server-only'

const CATALOG_BUCKET = 'trin-agent-catalog'
const PRODUCT_COLUMNS =
  'id, admin_id, category_id, sku, name, description, image_path, price, unit_of_measure, measure_value, status, track_stock, stock_quantity, z_index, display_order, created_at, updated_at'

function withImageUrl(supabase, product) {
  if (!product?.image_path) return { ...product, image_url: null }

  const { data } = supabase.storage
    .from(CATALOG_BUCKET)
    .getPublicUrl(product.image_path)

  return { ...product, image_url: data?.publicUrl || null }
}

function escapeLikeValue(value) {
  return value.replace(/[\\%_]/g, '\\$&')
}

function throwIfError(error) {
  if (error) throw error
}

function mapProductFields(payload) {
  const fieldMap = {
    categoryId: 'category_id',
    sku: 'sku',
    name: 'name',
    description: 'description',
    imagePath: 'image_path',
    price: 'price',
    unitOfMeasure: 'unit_of_measure',
    measureValue: 'measure_value',
    status: 'status',
    trackStock: 'track_stock',
    stockQuantity: 'stock_quantity',
    zIndex: 'z_index',
    displayOrder: 'display_order',
  }

  return Object.fromEntries(
    Object.entries(fieldMap)
      .filter(([key]) => Object.prototype.hasOwnProperty.call(payload, key))
      .map(([key, column]) => [column, payload[key]])
  )
}

async function getProductOrThrow(supabase, adminId, productId) {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_COLUMNS)
    .eq('admin_id', adminId)
    .eq('id', productId)
    .maybeSingle()

  throwIfError(error)
  return data
}

async function removeImageIfUnused(supabase, adminId, imagePath) {
  const { data: reference, error: referenceError } = await supabase
    .from('products')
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

export async function listProducts(
  supabase,
  { adminId, search, status, categoryId, page, pageSize }
) {
  const offset = (page - 1) * pageSize
  let productsQuery = supabase
    .from('products')
    .select(PRODUCT_COLUMNS, { count: 'exact' })
    .eq('admin_id', adminId)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false })
    .range(offset, offset + pageSize - 1)

  if (search) {
    productsQuery = productsQuery.ilike('name', `%${escapeLikeValue(search)}%`)
  }
  if (status !== 'all') productsQuery = productsQuery.eq('status', status)
  if (categoryId) productsQuery = productsQuery.eq('category_id', categoryId)

  const countQuery = (filters = []) => {
    let query = supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('admin_id', adminId)

    for (const [column, value] of filters) query = query.eq(column, value)
    return query
  }

  const [
    productsResult,
    categoriesResult,
    totalResult,
    availableResult,
    outOfStockResult,
  ] = await Promise.all([
    productsQuery,
    supabase
      .from('product_categories')
      .select('id, name, description, is_active')
      .eq('admin_id', adminId)
      .order('name', { ascending: true }),
    countQuery(),
    countQuery([['status', 'available']]),
    countQuery([
      ['status', 'available'],
      ['track_stock', true],
      ['stock_quantity', 0],
    ]),
  ])

  for (const result of [
    productsResult,
    categoriesResult,
    totalResult,
    availableResult,
    outOfStockResult,
  ]) {
    throwIfError(result.error)
  }

  const categoryNames = new Map(
    (categoriesResult.data || []).map((category) => [category.id, category.name])
  )

  return {
    products: (productsResult.data || []).map((product) => ({
      ...withImageUrl(supabase, product),
      category_name: categoryNames.get(product.category_id) || null,
    })),
    categories: categoriesResult.data || [],
    pagination: {
      page,
      pageSize,
      total: productsResult.count || 0,
      totalPages: Math.max(1, Math.ceil((productsResult.count || 0) / pageSize)),
    },
    summary: {
      total: totalResult.count || 0,
      available: availableResult.count || 0,
      outOfStock: outOfStockResult.count || 0,
    },
  }
}

export async function getProductDetails(supabase, adminId, productId) {
  const product = await getProductOrThrow(supabase, adminId, productId)
  if (!product) return null

  const { data: prompt, error } = await supabase
    .from('agent_prompt_templates')
    .select('content')
    .eq('admin_id', adminId)
    .eq('scope', 'products')
    .is('category_id', null)
    .eq('product_id', productId)
    .maybeSingle()

  throwIfError(error)
  return {
    product: withImageUrl(supabase, product),
    productPrompt: prompt?.content || '',
  }
}

export async function createProduct(supabase, adminId, payload) {
  const { data, error } = await supabase
    .from('products')
    .insert({ admin_id: adminId, ...mapProductFields(payload) })
    .select(PRODUCT_COLUMNS)
    .single()

  throwIfError(error)
  return withImageUrl(supabase, data)
}

export async function updateProduct(supabase, adminId, productId, payload) {
  const existing = await getProductOrThrow(supabase, adminId, productId)
  if (!existing) return null

  const updates = mapProductFields(payload)
  if (Object.keys(updates).length === 0) return withImageUrl(supabase, existing)

  const { data, error } = await supabase
    .from('products')
    .update(updates)
    .eq('admin_id', adminId)
    .eq('id', productId)
    .select(PRODUCT_COLUMNS)
    .single()

  throwIfError(error)

  const warnings = []
  if (existing.image_path && existing.image_path !== data.image_path) {
    try {
      await removeImageIfUnused(supabase, adminId, existing.image_path)
    } catch (storageError) {
      console.error('Não foi possível remover a imagem substituída do catálogo.', storageError)
      warnings.push('O produto foi salvo, mas a imagem anterior não pôde ser removida.')
    }
  }

  return { product: withImageUrl(supabase, data), warnings }
}

export async function archiveProduct(supabase, adminId, productId) {
  const { data, error } = await supabase
    .from('products')
    .update({ status: 'archived' })
    .eq('admin_id', adminId)
    .eq('id', productId)
    .select(PRODUCT_COLUMNS)
    .maybeSingle()

  throwIfError(error)
  return data ? withImageUrl(supabase, data) : null
}

export async function saveProductPrompt(
  supabase,
  { adminId, productId, userId, content }
) {
  const { data: existing, error: lookupError } = await supabase
    .from('agent_prompt_templates')
    .select('id, version')
    .eq('admin_id', adminId)
    .eq('scope', 'products')
    .is('category_id', null)
    .eq('product_id', productId)
    .maybeSingle()

  throwIfError(lookupError)

  if (!content.trim()) {
    if (!existing) return
    const { error } = await supabase
      .from('agent_prompt_templates')
      .delete()
      .eq('admin_id', adminId)
      .eq('id', existing.id)
    throwIfError(error)
    return
  }

  if (existing) {
    const { error } = await supabase
      .from('agent_prompt_templates')
      .update({
        content: content.trim(),
        is_active: true,
        version: existing.version + 1,
        updated_by: userId,
      })
      .eq('admin_id', adminId)
      .eq('id', existing.id)
    throwIfError(error)
    return
  }

  const { error } = await supabase.from('agent_prompt_templates').insert({
    admin_id: adminId,
    scope: 'products',
    product_id: productId,
    content: content.trim(),
    updated_by: userId,
  })
  throwIfError(error)
}

export async function createProductCategory(supabase, adminId, payload) {
  const { data, error } = await supabase
    .from('product_categories')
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

export async function discardProductImage(supabase, adminId, imagePath) {
  return removeImageIfUnused(supabase, adminId, imagePath)
}

export async function deleteProduct(supabase, adminId, productId) {
  const { data, error } = await supabase
    .from('products')
    .delete()
    .eq('admin_id', adminId)
    .eq('id', productId)
    .select(PRODUCT_COLUMNS)
    .maybeSingle()

  throwIfError(error)
  return data ? withImageUrl(supabase, data) : null
}

export async function updateProductCategory(supabase, adminId, categoryId, payload) {
  const { data, error } = await supabase
    .from('product_categories')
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
  // First, check if there are products using this category
  const { data: products, error: productsError } = await supabase
    .from('products')
    .select('id')
    .eq('admin_id', adminId)
    .eq('category_id', categoryId)
    .limit(1)

  throwIfError(productsError)

  // If there are products, set their category_id to null
  if (products && products.length > 0) {
    const { error: updateError } = await supabase
      .from('products')
      .update({ category_id: null })
      .eq('admin_id', adminId)
      .eq('category_id', categoryId)

    throwIfError(updateError)
  }

  // Now delete the category
  const { error } = await supabase
    .from('product_categories')
    .delete()
    .eq('admin_id', adminId)
    .eq('id', categoryId)

  throwIfError(error)
}
