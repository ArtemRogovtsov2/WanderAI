import { useState } from 'react'
import { useI18n } from '../../context/I18nContext.jsx'
import { trackWanderEvent } from '../../utils/analytics'

/**
 * @param {{ open: boolean, onClose: () => void, tour: import('../../types/tourTypes').TourItem | null, onConfirm: (budget: number) => void }} props
 */
export default function PromoteTourModal({ open, onClose, tour, onConfirm }) {
  const { t } = useI18n()
  const m = t.promoteModal
  const [budget, setBudget] = useState('2000')
  if (!open || !tour) return null

  function handleConfirm() {
    const n = Math.max(0, Number(budget) || 0)
    onConfirm(n)
    trackWanderEvent('wander_tour_promote', { tourSlug: tour.slug, budgetKgs: n, demo: true })
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-promo-title"
    >
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Close" onClick={onClose} />
      <div className="wa-msg-in relative z-[1] w-full max-w-md rounded-2xl border border-violet-500/30 bg-slate-900 p-5 shadow-2xl shadow-violet-950/40">
        <h2 id="wa-promo-title" className="font-display text-lg font-semibold text-white">
          {m.title}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {m.lead} «{tour.title}».
        </p>
        <p className="mt-2 text-xs text-amber-200/80">{m.demo}</p>
        <label className="wa-label mt-4" htmlFor="wa-promo-budget">
          {m.budgetLabel}
        </label>
        <input
          id="wa-promo-budget"
          type="number"
          min={0}
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          className="wa-input"
        />
        <p className="mt-2 text-xs text-slate-500">{m.hint}</p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="wa-btn-ghost w-full min-h-11 sm:w-auto">
            {m.cancel}
          </button>
          <button type="button" onClick={handleConfirm} className="wa-btn-primary w-full min-h-11 sm:w-auto">
            {m.confirm}
          </button>
        </div>
      </div>
    </div>
  )
}
