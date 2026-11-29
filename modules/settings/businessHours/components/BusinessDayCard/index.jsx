'use client'

import { FiTrash2 } from 'react-icons/fi'
import { ToggleSwitch } from '@/components/ui/ToggleSwitch'

export function BusinessDayCard({
  day,
  onToggle,
  onChangeInterval,
  onRemoveInterval,
  disabled = false,
}) {
  const isOpen = day.intervals.length > 0
  const interval = day.intervals[0] || { opens_at: '09:00', closes_at: '18:00' }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-800">{day.label}</h3>
          <p className="mt-1 text-xs text-slate-500">
            {isOpen ? 'Aberto' : 'Fechado'}
          </p>
        </div>
        <ToggleSwitch
          checked={isOpen}
          onChange={onToggle}
          disabled={disabled}
          label={isOpen ? 'Aberto' : 'Fechado'}
        />
      </header>

      {isOpen && (
        <div className="mt-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <label className="min-w-0 text-[11px] font-semibold text-slate-600">
              Abertura
              <input
                type="time"
                value={interval.opens_at}
                onChange={(event) =>
                  onChangeInterval(0, 'opens_at', event.target.value)
                }
                aria-label={`${day.label}: horário de abertura`}
                required
                disabled={disabled}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
              />
            </label>
            <span className="pb-2 text-xs text-slate-400">às</span>
            <label className="min-w-0 text-[11px] font-semibold text-slate-600">
              Fechamento
              <input
                type="time"
                value={interval.closes_at}
                onChange={(event) =>
                  onChangeInterval(0, 'closes_at', event.target.value)
                }
                aria-label={`${day.label}: horário de fechamento`}
                required
                disabled={disabled}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
              />
            </label>
          </div>
        </div>
      )}
    </section>
  )
}
