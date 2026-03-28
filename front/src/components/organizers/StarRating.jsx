/** Звёзды и число (например 4.8/5). */
export default function StarRating({ value, max = 5, showNumeric = true, size = 'sm' }) {
  const v = Math.min(max, Math.max(0, Number(value) || 0))
  const filled = Math.round(v)
  const dim = size === 'md' ? 'text-base' : 'text-sm'
  return (
    <span className={`inline-flex items-center gap-1.5 ${dim}`} title={`${v.toFixed(1)} / ${max}`}>
      <span className="inline-flex tracking-tight text-amber-400" aria-hidden>
        {Array.from({ length: max }, (_, i) => (
          <span key={i} className={i < filled ? '' : 'text-slate-600'}>
            ★
          </span>
        ))}
      </span>
      {showNumeric ? (
        <span className="font-medium tabular-nums text-slate-200">
          {v.toFixed(1)}/{max}
        </span>
      ) : null}
    </span>
  )
}
