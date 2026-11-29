import assert from 'node:assert/strict'
import test from 'node:test'
import {
  describeEvolutionWebhookResponse,
  normalizeEvolutionWebhookResponse,
} from '../../../modules/whatsapp/services/evolutionWebhookResponse.js'

test('normalizes the Evolution API response wrapped in a single item array', () => {
  const normalized = normalizeEvolutionWebhookResponse([
    {
      instance: {
        instanceName: 'trx_example',
        status: 'connecting',
      },
      qrcode: {
        base64: 'data:image/png;base64,AAAA',
      },
    },
  ])

  assert.deepEqual(normalized, {
    success: true,
    instanceName: 'trx_example',
    status: 'qr_pending',
    qrCode: 'data:image/png;base64,AAAA',
  })
})

test('normalizes an already connected Evolution instance without a QR code', () => {
  const normalized = normalizeEvolutionWebhookResponse({
    instance: {
      instanceName: 'trx_example',
      status: 'open',
    },
  })

  assert.deepEqual(normalized, {
    success: true,
    instanceName: 'trx_example',
    status: 'connected',
  })
})

test('preserves the existing flat webhook response contract', () => {
  const response = {
    success: true,
    instanceName: 'trx_example',
    status: 'qr_pending',
    qrCode: 'data:image/png;base64,AAAA',
  }

  assert.deepEqual(normalizeEvolutionWebhookResponse(response), response)
})

test('maps the direct n8n response status connecting to qr_pending', () => {
  const normalized = normalizeEvolutionWebhookResponse({
    success: true,
    instanceName: 'trx_example',
    status: 'connecting',
    qrCode: 'data:image/png;base64,AAAA',
  })

  assert.deepEqual(normalized, {
    success: true,
    instanceName: 'trx_example',
    status: 'qr_pending',
    qrCode: 'data:image/png;base64,AAAA',
  })
})

test('adds the PNG data URL prefix when n8n returns raw base64 QR data', () => {
  const normalized = normalizeEvolutionWebhookResponse({
    success: true,
    instanceName: 'trx_example',
    status: 'qr_pending',
    qrCode: '  iVBORw0KGgo=\n',
  })

  assert.equal(normalized.qrCode, 'data:image/png;base64,iVBORw0KGgo=')
})

test('normalizes raw base64 from the Evolution qrcode field', () => {
  const normalized = normalizeEvolutionWebhookResponse({
    instance: {
      instanceName: 'trx_example',
      status: 'connecting',
    },
    qrcode: {
      base64: 'iVBORw0KGgo=',
    },
  })

  assert.equal(normalized.qrCode, 'data:image/png;base64,iVBORw0KGgo=')
})

test('rejects ambiguous arrays and unrecognized provider states', () => {
  assert.equal(normalizeEvolutionWebhookResponse([{}, {}]), null)
  assert.equal(
    normalizeEvolutionWebhookResponse({
      instance: { instanceName: 'trx_example', status: 'close' },
    }),
    null
  )
})

test('describes response shape without including QR content', () => {
  const description = describeEvolutionWebhookResponse({
    body: [
      {
        instance: { instanceName: 'trx_example', status: 'connecting' },
        qrcode: { base64: 'data:image/png;base64,secret-qr-content' },
      },
    ],
  })

  const serializedDescription = JSON.stringify(description)
  assert.match(serializedDescription, /image-data-url/)
  assert.doesNotMatch(serializedDescription, /secret-qr-content/)
})
