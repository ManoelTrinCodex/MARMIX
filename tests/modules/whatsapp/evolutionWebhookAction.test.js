import assert from 'node:assert/strict'
import test from 'node:test'
import { getEvolutionWebhookAction } from '../../../modules/whatsapp/services/evolutionWebhookAction.js'

test('requests direct reconnection for an existing disconnected instance', () => {
  assert.equal(
    getEvolutionWebhookAction({ status: 'disconnected' }),
    'reconnect'
  )
})

test('requests a fresh QR for an existing pending instance', () => {
  assert.equal(getEvolutionWebhookAction({ status: 'qr_pending' }), 'reconnect')
})

test('uses the create-or-reconnect flow for new, failed, or pending setup records', () => {
  assert.equal(getEvolutionWebhookAction(null), 'create_or_reconnect')
  assert.equal(
    getEvolutionWebhookAction({ status: 'error' }),
    'create_or_reconnect'
  )
  assert.equal(
    getEvolutionWebhookAction({ status: 'pending_setup' }),
    'create_or_reconnect'
  )
})
