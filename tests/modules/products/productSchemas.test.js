import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createProductSchema,
  updateProductSchema,
} from '../../../modules/products/schemas/productSchemas.js'

const validProduct = {
  categoryId: null,
  sku: null,
  name: 'Ração Premium',
  description: 'Saco de 5 kg',
  imagePath: null,
  price: 89.9,
  unitOfMeasure: 'pacote',
  measureValue: 5,
  status: 'available',
  trackStock: true,
  stockQuantity: 12,
  zIndex: 0,
  displayOrder: 1,
  productPrompt: 'Informe o peso da embalagem.',
}

test('accepts product data for units, measured quantities, stock and instructions', () => {
  const result = createProductSchema.safeParse(validProduct)

  assert.equal(result.success, true)
  assert.equal(result.data.productPrompt, validProduct.productPrompt)
})

test('rejects negative prices and stock quantities', () => {
  assert.equal(
    createProductSchema.safeParse({ ...validProduct, price: -1 }).success,
    false
  )
  assert.equal(
    createProductSchema.safeParse({ ...validProduct, stockQuantity: -1 }).success,
    false
  )
})

test('supports archiving without requiring the full product form', () => {
  const result = updateProductSchema.safeParse({ status: 'archived' })

  assert.equal(result.success, true)
  assert.deepEqual(result.data, { status: 'archived' })
})

test('rejects empty product updates', () => {
  assert.equal(updateProductSchema.safeParse({}).success, false)
})
