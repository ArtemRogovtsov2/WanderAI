/** Точки [lat, lon] как у Leaflet. */
export type LatLng = [number, number]

const EARTH_M = 6371000
const DEFAULT_TOILET_EVERY_M = 30_000
const DEFAULT_CAFE_EVERY_M = 60_000
const MAX_SUGGESTED_BREAKS = 40

function toRad(d: number) {
  return (d * Math.PI) / 180
}

/** Расстояние между двумя точками по поверхности сферы, метры. */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b[0] - a[0])
  const dLon = toRad(b[1] - a[1])
  const la1 = toRad(a[0])
  const la2 = toRad(b[0])
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

function polylineLengthMeters(latlngs: LatLng[]): number {
  let t = 0
  for (let i = 0; i < latlngs.length - 1; i++) {
    t += haversineMeters(latlngs[i], latlngs[i + 1])
  }
  return t
}

/** Суммарная длина ломаной по сфере, км. */
export function polylineLengthKm(latlngs: LatLng[]): number {
  if (latlngs.length < 2) return 0
  return polylineLengthMeters(latlngs) / 1000
}

/** Точка на полилинии на заданном расстоянии от начала (метры). */
export function pointAtDistanceAlongPolyline(latlngs: LatLng[], targetM: number): LatLng | null {
  if (latlngs.length < 2) return null
  if (targetM <= 0) return [...latlngs[0]] as LatLng

  let acc = 0
  for (let i = 0; i < latlngs.length - 1; i++) {
    const a = latlngs[i]
    const b = latlngs[i + 1]
    const seg = haversineMeters(a, b)
    if (acc + seg >= targetM - 1e-3) {
      const t = seg < 1e-6 ? 0 : (targetM - acc) / seg
      return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
    }
    acc += seg
  }
  const last = latlngs[latlngs.length - 1]
  return [last[0], last[1]]
}

export type RouteBreakKind = 'toilet' | 'both'

export interface RouteBreakSuggestion {
  kind: RouteBreakKind
  /** Расстояние от старта по линии маршрута, км (для подписи). */
  distanceKm: number
  lat: number
  lon: number
}

/**
 * Вдоль геометрии маршрута: каждые ~30 км — санитарная остановка,
 * на кратных ~60 км — совмещённо «кафе + санитарная» (одна точка на 60 км).
 */
export function suggestRouteBreaks(
  latlngs: LatLng[],
  options?: { toiletEveryM?: number; cafeEveryM?: number; maxBreaks?: number }
): RouteBreakSuggestion[] {
  const toiletEvery = options?.toiletEveryM ?? DEFAULT_TOILET_EVERY_M
  const cafeEvery = options?.cafeEveryM ?? DEFAULT_CAFE_EVERY_M
  const maxBreaks = options?.maxBreaks ?? MAX_SUGGESTED_BREAKS

  if (latlngs.length < 2) return []

  const total = polylineLengthMeters(latlngs)
  if (total < toiletEvery * 0.85) return []

  const out: RouteBreakSuggestion[] = []
  for (let d = toiletEvery; d < total && out.length < maxBreaks; d += toiletEvery) {
    const pt = pointAtDistanceAlongPolyline(latlngs, d)
    if (!pt) break
    const isBoth = Number.isInteger(d / cafeEvery)
    out.push({
      kind: isBoth ? 'both' : 'toilet',
      distanceKm: Math.round(d / 1000),
      lat: pt[0],
      lon: pt[1],
    })
  }
  return out
}
