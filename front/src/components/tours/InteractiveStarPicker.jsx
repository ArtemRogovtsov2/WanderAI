/**
 * Выбор оценки 1–5 звёздами (интерактив).
 * @param {{ value: number, onChange: (n: number) => void, disabled?: boolean, label?: string }} props
 */
export default function InteractiveStarPicker({ value, onChange, disabled, label }) {
  const v = Math.min(5, Math.max(0, Number(value) || 0))
  return (
    <div className="flex flex-col gap-2">
      {label ? (
        <span className="text-xs font-medium text-slate-400" id="wa-star-label">
          {label}
        </span>
      ) : null}
      <div
        className="flex gap-1"
        role="radiogroup"
        aria-labelledby={label ? 'wa-star-label' : undefined}
        aria-label={label}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            disabled={disabled}
            role="radio"
            aria-checked={v === n}
            onClick={() => onChange(n)}
            className={`min-h-11 min-w-11 rounded-lg text-xl transition ${
              n <= v ? 'text-amber-400' : 'text-slate-600'
            } hover:bg-white/5 disabled:opacity-40`}
          >
            ★
          </button>
        ))}
      </div>
    </div>
  )
}
