import assert from 'node:assert/strict'
import test from 'node:test'
import { companyProfileSchema } from '../../../modules/company/schemas/companySchemas.js'

const validCompany = {
  name: 'Empresa Exemplo',
  trade_name: '',
  cnpj: '12.345.678/0001-90',
  email: 'contato@example.com',
  phone: '',
  website: '',
  logo_path: null,
  address: '',
  zip_code: '',
  city: '',
  state: '',
  instagram: '',
  facebook: '',
}

test('normalizes optional company fields and CNPJ for database storage', () => {
  const result = companyProfileSchema.safeParse(validCompany)

  assert.equal(result.success, true)
  assert.equal(result.data.cnpj, '12345678000190')
  assert.equal(result.data.email, 'contato@example.com')
  assert.equal(result.data.website, null)
})

test('requires a company name and validates CNPJ, email and web links', () => {
  for (const invalidCompany of [
    { ...validCompany, name: ' ' },
    { ...validCompany, cnpj: '123' },
    { ...validCompany, email: 'nao-e-email' },
    { ...validCompany, website: 'site-invalido' },
  ]) {
    assert.equal(companyProfileSchema.safeParse(invalidCompany).success, false)
  }
})
