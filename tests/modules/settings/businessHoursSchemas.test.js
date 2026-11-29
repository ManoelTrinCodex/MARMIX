import assert from 'node:assert/strict'
import test from 'node:test'
import { weeklyBusinessHoursSchema } from '../../../modules/settings/businessHours/schemas/businessHoursSchemas.js'

const validSchedule = {
  timezone: 'America/Sao_Paulo',
  hours: [
    { weekday: 1, opens_at: '09:00', closes_at: '12:00' },
    { weekday: 1, opens_at: '13:00', closes_at: '18:00' },
  ],
}

test('accepts multiple non-overlapping intervals on the same weekday', () => {
  assert.equal(weeklyBusinessHoursSchema.safeParse(validSchedule).success, true)
})

test('rejects invalid time ranges and overlapping intervals', () => {
  const invalidClosing = weeklyBusinessHoursSchema.safeParse({
    ...validSchedule,
    hours: [{ weekday: 1, opens_at: '12:00', closes_at: '12:00' }],
  })
  const overlap = weeklyBusinessHoursSchema.safeParse({
    ...validSchedule,
    hours: [
      { weekday: 1, opens_at: '09:00', closes_at: '14:00' },
      { weekday: 1, opens_at: '13:00', closes_at: '18:00' },
    ],
  })

  assert.equal(invalidClosing.success, false)
  assert.equal(overlap.success, false)
})

test('accepts a fully closed week and rejects malformed time values', () => {
  assert.equal(
    weeklyBusinessHoursSchema.safeParse({
      timezone: 'America/Sao_Paulo',
      hours: [],
    }).success,
    true
  )
  assert.equal(
    weeklyBusinessHoursSchema.safeParse({
      ...validSchedule,
      hours: [{ weekday: 0, opens_at: '24:00', closes_at: '25:00' }],
    }).success,
    false
  )
})
