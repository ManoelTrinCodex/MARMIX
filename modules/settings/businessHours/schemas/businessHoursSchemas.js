import { z } from 'zod'

const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/

const businessHourSlotSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  opens_at: z.string().regex(timePattern, 'Informe um horário válido.'),
  closes_at: z.string().regex(timePattern, 'Informe um horário válido.'),
})

export const weeklyBusinessHoursSchema = z
  .object({
    timezone: z.string().trim().max(64).default('America/Sao_Paulo'),
    hours: z.array(businessHourSlotSchema).max(42),
  })
  .superRefine(({ hours }, context) => {
    const starts = new Set()
    const grouped = new Map()

    hours.forEach((slot, index) => {
      if (slot.opens_at >= slot.closes_at) {
        context.addIssue({
          code: 'custom',
          path: ['hours', index, 'closes_at'],
          message: 'O fechamento deve ser posterior à abertura no mesmo dia.',
        })
      }

      const uniqueKey = `${slot.weekday}:${slot.opens_at}`
      if (starts.has(uniqueKey)) {
        context.addIssue({
          code: 'custom',
          path: ['hours', index, 'opens_at'],
          message: 'Já existe um intervalo com esse horário de abertura.',
        })
      }
      starts.add(uniqueKey)

      const daySlots = grouped.get(slot.weekday) || []
      daySlots.push({ ...slot, index })
      grouped.set(slot.weekday, daySlots)
    })

    for (const daySlots of grouped.values()) {
      const sortedSlots = [...daySlots].sort((a, b) =>
        a.opens_at.localeCompare(b.opens_at)
      )

      for (let index = 1; index < sortedSlots.length; index += 1) {
        if (sortedSlots[index].opens_at < sortedSlots[index - 1].closes_at) {
          context.addIssue({
            code: 'custom',
            path: ['hours', sortedSlots[index].index, 'opens_at'],
            message: 'Os intervalos do mesmo dia não podem se sobrepor.',
          })
        }
      }
    }
  })
