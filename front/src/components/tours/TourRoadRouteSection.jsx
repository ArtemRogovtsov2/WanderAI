/**
 * @param {{ route: import('../../types/tourTypes').TourRoadRoute, labels: Record<string, string>, showSummary?: boolean }} props
 */
export default function TourRoadRouteSection({ route, labels, showSummary = true }) {
  if (!route) return null
  const hasLegs = Array.isArray(route.legs) && route.legs.length > 0
  const flatStops = route?.stops?.length ? route.stops : []

  if (hasLegs) {
    return (
      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold text-white">{labels.sectionTitle}</h2>
        {showSummary && route.summary ? (
          <p className="mt-2 text-sm leading-relaxed text-slate-400">{route.summary}</p>
        ) : null}
        {route.totalTravelMinutes != null && Number.isFinite(route.totalTravelMinutes) ? (
          <p className="mt-3 text-sm font-medium text-teal-200/90">
            {labels.totalTravel}: ~{route.totalTravelMinutes} {labels.minutes}
          </p>
        ) : null}
        <div className="mt-6 space-y-10">
          {route.legs.map((leg) => (
            <div key={leg.day}>
              <h3 className="font-medium text-violet-200/95">
                {(labels.roadDay || 'День {n}').replace('{n}', String(leg.day))}
                {leg.title ? ` — ${leg.title}` : ''}
              </h3>
              {leg.summary ? <p className="mt-1 text-sm text-slate-500">{leg.summary}</p> : null}
              {leg.overnight ? (
                <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-950/20 px-3 py-2 text-sm text-amber-100/90">
                  <span className="font-semibold text-amber-200/95">{labels.roadOvernight || 'Ночёвка'}: </span>
                  {leg.overnight.name}
                  {leg.overnight.comment ? ` — ${leg.overnight.comment}` : ''}
                </div>
              ) : null}
              {leg.stops.length ? (
                <StopList labels={labels} stops={leg.stops} keyPrefix={`d${leg.day}-`} />
              ) : null}
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (!flatStops.length) return null
  return (
    <section className="mt-10">
      <h2 className="font-display text-lg font-semibold text-white">{labels.sectionTitle}</h2>
      {showSummary && route.summary ? (
        <p className="mt-2 text-sm leading-relaxed text-slate-400">{route.summary}</p>
      ) : null}
      {route.totalTravelMinutes != null && Number.isFinite(route.totalTravelMinutes) ? (
        <p className="mt-3 text-sm font-medium text-teal-200/90">
          {labels.totalTravel}: ~{route.totalTravelMinutes} {labels.minutes}
        </p>
      ) : null}
      <StopList labels={labels} stops={flatStops} keyPrefix="" />
    </section>
  )
}

/** @param {{ labels: Record<string, string>, stops: import('../../types/tourTypes').TourRoadStop[], keyPrefix?: string }} */
function StopList({ labels, stops, keyPrefix = '' }) {
  return (
    <ol className="mt-5 space-y-0 border-l-2 border-violet-500/35 pl-4">
      {stops.map((stop, idx) => (
        <li key={`${keyPrefix}${stop.order}-${idx}`} className="relative pb-6 pl-2 last:pb-0">
          <span
            className="absolute -left-[calc(0.5rem+5px)] top-1 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border-2 border-slate-900 bg-slate-800 text-lg shadow-md"
            title={typeLabel(labels, stop.stopType)}
          >
            {typeIcon(stop.stopType)}
          </span>
          <div className="rounded-xl border border-white/10 bg-slate-950/55 p-4 pt-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="font-medium text-white">{stop.name}</p>
              <span className="shrink-0 rounded-full border border-violet-500/30 bg-violet-950/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-200/90">
                {typeLabel(labels, stop.stopType)}
              </span>
            </div>
            {(stop.arrivalTime || stop.departureTime) && (
              <p className="mt-2 text-xs text-slate-400">
                {stop.arrivalTime ? `${labels.arrival} ${stop.arrivalTime}` : null}
                {stop.arrivalTime && stop.departureTime ? ' · ' : null}
                {stop.departureTime ? `${labels.departure} ${stop.departureTime}` : null}
              </p>
            )}
            {stop.legMinutesFromPrevious != null && stop.legMinutesFromPrevious > 0 && idx > 0 ? (
              <p className="mt-1 text-xs text-slate-500">
                {labels.legFromPrev}: ~{stop.legMinutesFromPrevious} {labels.minutes}
              </p>
            ) : null}
            {stop.lat != null && stop.lng != null ? (
              <p className="mt-1 font-mono text-[10px] text-slate-600">
                {stop.lat.toFixed(4)}, {stop.lng.toFixed(4)}
              </p>
            ) : null}
            {stop.comment ? <p className="mt-2 text-sm leading-relaxed text-slate-300">{stop.comment}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  )
}

/** @param {import('../../types/tourTypes').TourRoadStopType} t */
function typeIcon(t) {
  switch (t) {
    case 'food':
      return '🍽️'
    case 'toilet':
      return '🚻'
    case 'photo':
      return '📷'
    case 'rest':
      return '🛋️'
    case 'fuel':
      return '⛽'
    case 'lodging':
      return '🏨'
    default:
      return '📍'
  }
}

/** @param {Record<string, string>} labels @param {import('../../types/tourTypes').TourRoadStopType} t */
function typeLabel(labels, t) {
  const key = `type_${t}`
  return labels[key] || labels.type_waypoint || t
}
