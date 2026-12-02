import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createCardapioItemSchema,
  updateCardapioItemSchema,
} from '../../../modules/marmitex/cardapio/schemas/productSchemas.js'

const validItem = {
  categoryId: null,
  name: 'Arroz Branco',
  description: 'Arroz soltinho temperado',
  imagePath: null,
  status: 'available',
  zIndex: 0,
  displayOrder: 1,
  productPrompt: 'Item base do marmitex.',
}

test('accepts cardapio item data with simplified fields', () => {
  const result = createCardapioItemSchema.safeParse(validItem)

  assert.equal(result.success, true)
  assert.equal(result.data.productPrompt, validItem.productPrompt)
})

test('rejects invalid status values', () => {
  assert.equal(
    createCardapioItemSchema.safeParse({ ...validItem, status: 'invalid' }).success,
    false
  )
})

test('supports archiving without requiring the full item form', () => {
  const result = updateCardapioItemSchema.safeParse({ status: 'archived' })

  assert.equal(result.success, true)
  assert.deepEqual(result.data, { status: 'archived' })
})

test('rejects empty item updates', () => {
  assert.equal(updateCardapioItemSchema.safeParse({}).success, false)
})
