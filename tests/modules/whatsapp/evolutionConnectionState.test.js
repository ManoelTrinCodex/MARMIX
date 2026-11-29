import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeEvolutionConnectionState } from '../../../modules/whatsapp/services/evolutionConnectionState.js'

test('maps Evolution open state to connected', () => {
  assert.equal(
    normalizeEvolutionConnectionState(
      { instance: { instanceName: 'trx_example', state: 'open' } },
      'trx_example'
    ),
    'connected'
  )
})

test('maps Evolution connecting state to qr_pending', () => {
  assert.equal(
    normalizeEvolutionConnectionState(
      { instance: { instanceName: 'trx_example', state: 'connecting' } },
      'trx_example'
    ),
    'qr_pending'
  )
})

test('maps Evolution close state to disconnected', () => {
  assert.equal(
    normalizeEvolutionConnectionState(
      { instance: { instanceName: 'trx_example', state: 'close' } },
      'trx_example'
    ),
    'disconnected'
  )
})

test('rejects a response for a different or unknown instance', () => {
  assert.equal(
    normalizeEvolutionConnectionState(
      { instance: { instanceName: 'trx_other', state: 'open' } },
      'trx_example'
    ),
    null
  )
  assert.equal(
    normalizeEvolutionConnectionState(
      { instance: { instanceName: 'trx_example', state: 'unknown' } },
      'trx_example'
    ),
    null
  )
  assert.equal(
    normalizeEvolutionConnectionState(
      { instance: { instanceName: 'trx_example', state: 'constructor' } },
      'trx_example'
    ),
    null
  )
})
