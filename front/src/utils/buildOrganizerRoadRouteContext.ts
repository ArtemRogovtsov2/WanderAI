import type { TourRoadLeg, TourRoadOvernight, TourRoadRoute, TourRoadStop } from '../types/tourTypes'
import { geocodeQuery } from './geocodeClient.js'
import { fetchDrivingRouteLatLngs } from './routeClient.js'
import {
  haversineMeters,
  pointAtDistanceAlongPolyline,
  polylineLengthKm,
  suggestRouteBreaks,
  type LatLng,
} from './mapRouteBreaks.js'

const KG_HINT = 'Кыргызстан'

function withKyrgyzHint(q: string): string {
  const s = q.trim()
  if (!s) return s
  if (/кыргыз|kyrgyz|kirgiz/i.test(s)) return s
  return `${s}, ${KG_HINT}`
}

export type DaySegmentForPrompt = {
  day: number
  fromKm: number
  toKm: number
  lengthKm: number
}

export type RoadRouteSamplePoint = {
  kmFromStart: number
  lat: number
  lon: number
}

/**
 * Сегменты по дням: равномерное разбиение длины полилинии.
 */
export function splitPolylineIntoDaySegments(
  polyline: LatLng[],
  durationDays: number
): DaySegmentForPrompt[] {
  const D = Math.max(1, Math.floor(durationDays))
  const totalKm = polylineLengthKm(polyline)
  if (D < 2 || totalKm < 1e-6) {
    return [{ day: 1, fromKm: 0, toKm: totalKm, lengthKm: totalKm }]
  }
  const out: DaySegmentForPrompt[] = []
  for (let d = 0; d < D; d++) {
    const fromKm = (totalKm * d) / D
    const toKm = (totalKm * (d + 1)) / D
    out.push({
      day: d + 1,
      fromKm,
      toKm,
      lengthKm: toKm - fromKm,
    })
  }
  return out
}

/** Ближайшая к p точка на сегменте [a,b] в плоскости lat/lon (достаточно для снапа к трассе). */
function closestPointOnSegment(p: LatLng, a: LatLng, b: LatLng): LatLng {
  const [plat, plon] = p
  const [alat, alon] = a
  const [blat, blon] = b
  const dx = blat - alat
  const dy = blon - alon
  const den = dx * dx + dy * dy
  const t = den < 1e-18 ? 0 : ((plat - alat) * dx + (plon - alon) * dy) / den
  const u = Math.max(0, Math.min(1, t))
  return [alat + u * dx, alon + u * dy]
}

/**
 * Проекция точки на полилинию: ближайшая точка на ломаной (м по дуге — минимизируем по сегментам).
 */
export function snapLatLngToPolyline(point: LatLng, polyline: LatLng[]): LatLng | null {
  if (polyline.length < 1) return null
  if (polyline.length === 1) return [polyline[0][0], polyline[0][1]]

  let best: LatLng = polyline[0]
  let bestD = Number.POSITIVE_INFINITY
  for (let i = 0; i < polyline.length - 1; i++) {
    const a = polyline[i]
    const b = polyline[i + 1]
    const c = closestPointOnSegment(point, a, b)
    const d = haversineMeters(point, c)
    if (d < bestD) {
      bestD = d
      best = c
    }
  }
  return [best[0], best[1]]
}

/**
 * 2–3 внутренние точки вдоль пути (не старт/финиш) на долях длины, для фактов в промпт.
 */
export function sampleRoutePointsForPrompt(polyline: LatLng[], count = 3): RoadRouteSamplePoint[] {
  if (polyline.length < 2) return []
  const totalKm = polylineLengthKm(polyline)
  const totalM = totalKm * 1000
  if (totalM < 1) return []
  const fracs = count <= 1 ? [0.5] : count === 2 ? [0.35, 0.65] : [0.25, 0.5, 0.75]
  const out: RoadRouteSamplePoint[] = []
  for (const f of fracs) {
    const m = f * totalM
    const ll = pointAtDistanceAlongPolyline(polyline, m)
    if (!ll) continue
    out.push({
      kmFromStart: f * totalKm,
      lat: ll[0],
      lon: ll[1],
    })
  }
  return out
}

function buildStatsText(params: {
  fromLabel: string
  toLabel: string
  distanceKm: number
  estimatedDriveMinutes: number
  daySegments: DaySegmentForPrompt[]
  samples: RoadRouteSamplePoint[]
}): string {
  const lines: string[] = [
    'Ориентир по маршруту (расчёт по дорогам OpenStreetMap / OSRM; для согласования, не гарантия точного времени):',
    `- Примерная длина пути по дорогам: ~${params.distanceKm.toFixed(0)} км.`,
    `- Оценка времени в движении без остановок: ~${params.estimatedDriveMinutes} мин (оценка по средней скорости, горы/участки — медленнее).`,
    `- Старт (геокод): ${params.fromLabel}`,
    `- Финиш (геокод): ${params.toLabel}`,
  ]
  if (params.daySegments.length > 1) {
    lines.push('Сегментация по дням (по длине пути, равномерно):')
    for (const s of params.daySegments) {
      lines.push(
        `  — День ${s.day}: примерно с ${s.fromKm.toFixed(0)} по ${s.toKm.toFixed(0)} км от старта (сегмент ~${s.lengthKm.toFixed(0)} км).`
      )
    }
  }
  if (params.samples.length) {
    lines.push('Контрольные точки вдоль трассы (координаты вдоль линии маршрута):')
    for (const s of params.samples) {
      lines.push(
        `  — ~${s.kmFromStart.toFixed(0)} км: ${s.lat.toFixed(4)}°N, ${s.lon.toFixed(4)}°E`
      )
    }
  }
  return lines.join('\n')
}

export type BuildOrganizerRoadRouteContextResult = {
  polyline: LatLng[]
  distanceKm: number
  estimatedDriveMinutes: number
  from: { lat: number; lon: number; display_name?: string }
  to: { lat: number; lon: number; display_name?: string }
  /** Текст-блок для пользовательского промпта (русский) */
  statsForPrompt: string
  daySegments: DaySegmentForPrompt[]
  samplePointsAlong: RoadRouteSamplePoint[]
}

/**
 * Геокод from/to → геометрия маршрута и факты для промпта. Возврат `null` при сбое геокодинга или пустом маршруте.
 */
export async function buildOrganizerRoadRouteContext(
  fromPlace: string,
  toPlace: string,
  durationDays: number
): Promise<BuildOrganizerRoadRouteContextResult | null> {
  const a = (fromPlace || '').trim()
  const b = (toPlace || '').trim()
  if (!a || !b) return null

  const gFrom = await geocodeQuery(withKyrgyzHint(a))
  const gTo = await geocodeQuery(withKyrgyzHint(b))
  if (!gFrom || !gTo) return null

  const polyline = await fetchDrivingRouteLatLngs([
    { lat: gFrom.lat, lon: gFrom.lon },
    { lat: gTo.lat, lon: gTo.lon },
  ])
  if (!polyline || polyline.length < 2) return null

  const distanceKm = polylineLengthKm(polyline)
  // Оценка: в среднем 48 км/ч на смешанной трассе
  const estimatedDriveMinutes = Math.max(1, Math.round((distanceKm / 48) * 60))
  const daySegments = splitPolylineIntoDaySegments(polyline, Math.max(1, Math.floor(durationDays || 1)))
  const samplePointsAlong = sampleRoutePointsForPrompt(polyline, 3)
  const statsForPrompt = buildStatsText({
    fromLabel: gFrom.display_name || a,
    toLabel: gTo.display_name || b,
    distanceKm,
    estimatedDriveMinutes,
    daySegments,
    samples: samplePointsAlong,
  })

  return {
    polyline,
    distanceKm,
    estimatedDriveMinutes,
    from: { lat: gFrom.lat, lon: gFrom.lon, display_name: gFrom.display_name },
    to: { lat: gTo.lat, lon: gTo.lon, display_name: gTo.display_name },
    statsForPrompt,
    daySegments,
    samplePointsAlong,
  }
}

/**
 * Снап координат остановки к трассе; обновляет lat/lng in-place через возврат нового объекта.
 */
export function snapStopCoordsToPolyline(
  stop: TourRoadStop,
  polyline: LatLng[] | null
): TourRoadStop {
  if (!polyline || polyline.length < 2 || stop.lat == null || stop.lng == null) return stop
  const s = snapLatLngToPolyline([stop.lat, stop.lng], polyline)
  if (!s) return stop
  return { ...stop, lat: s[0], lng: s[1] }
}

async function geocodeStopName(name: string): Promise<{ lat: number; lon: number } | null> {
  const n = (name || '').trim()
  if (!n) return null
  const g = await geocodeQuery(withKyrgyzHint(n))
  return g ? { lat: g.lat, lon: g.lon } : null
}

/**
 * Подставляет координаты (геокод по name) и снап к полилинии для всех остановок и ночёвок.
 */
export async function enrichTourRoadRouteWithGeometry(
  route: TourRoadRoute,
  polyline: LatLng[] | null
): Promise<TourRoadRoute> {
  if (!polyline || polyline.length < 2) return route

  const fixStop = async (s: TourRoadStop): Promise<TourRoadStop> => {
    if (s.lat != null && s.lng != null) return snapStopCoordsToPolyline(s, polyline)
    const g = await geocodeStopName(s.name)
    if (!g) return s
    return snapStopCoordsToPolyline({ ...s, lat: g.lat, lng: g.lon }, polyline)
  }

  const fixOvernight = async (o: TourRoadOvernight | undefined): Promise<TourRoadOvernight | undefined> => {
    if (!o) return undefined
    if (o.lat != null && o.lng != null) {
      const s = snapLatLngToPolyline([o.lat, o.lng], polyline)
      if (!s) return o
      return { ...o, lat: s[0], lng: s[1] }
    }
    const g = await geocodeStopName(o.name)
    if (!g) return o
    const s = snapLatLngToPolyline([g.lat, g.lon], polyline)
    if (!s) return { ...o, lat: g.lat, lng: g.lon }
    return { ...o, lat: s[0], lng: s[1] }
  }

  let next = { ...route }

  if (route.legs && route.legs.length > 0) {
    const legs: TourRoadLeg[] = []
    for (const leg of route.legs) {
      const stops: TourRoadStop[] = []
      for (const st of leg.stops) {
        stops.push(await fixStop(st))
      }
      const overnight = await fixOvernight(leg.overnight)
      legs.push({ ...leg, stops, overnight })
    }
    const flat: TourRoadStop[] = []
    let order = 1
    for (const leg of legs) {
      for (const s of leg.stops) {
        flat.push({ ...s, order: order++, dayIndex: s.dayIndex ?? leg.day })
      }
    }
    next = { ...next, legs, stops: flat }
  } else {
    const stops: TourRoadStop[] = []
    for (const st of route.stops) {
      stops.push(await fixStop(st))
    }
    next = { ...next, stops }
  }

  return next
}

/**
 * Если остановок мало, добавляет ориентиры вдоль трассы (эвристика mapRouteBreaks), тип toilet/both.
 */
export function mergeSuggestRouteBreaksIfSparse(
  route: TourRoadRoute,
  polyline: LatLng[] | null,
  opts?: { minStops?: number; minDistanceKm?: number }
): TourRoadRoute {
  const minStops = opts?.minStops ?? 4
  const minDistanceKm = opts?.minDistanceKm ?? 80
  if (!polyline || polyline.length < 2) return route
  if (route.legs && route.legs.length > 1) return route
  if (route.stops.length >= minStops) return route
  if (polylineLengthKm(polyline) < minDistanceKm) return route

  const suggestions = suggestRouteBreaks(polyline, { maxBreaks: 6 })
  if (suggestions.length === 0) return route

  const existing = new Set(
    route.stops
      .filter((s) => s.lat != null && s.lng != null)
      .map((s) => `${s.lat!.toFixed(3)}_${s.lng!.toFixed(3)}`)
  )

  const extra: TourRoadStop[] = []
  let o = route.stops.length + 1
  for (const s of suggestions) {
    if (extra.length + route.stops.length >= minStops) break
    const k = `${s.lat.toFixed(3)}_${s.lon.toFixed(3)}`
    if (existing.has(k)) continue
    existing.add(k)
    extra.push({
      order: o++,
      name: s.kind === 'both' ? 'Ориентир: кафе и санитарная' : 'Ориентир: санитарная остановка',
      lat: s.lat,
      lng: s.lon,
      stopType: s.kind === 'both' ? 'food' : 'toilet',
      comment: `~${s.distanceKm.toFixed(0)} км от старта по трассе (добавлено автоматически).`,
      legMinutesFromPrevious: 0,
    })
  }
  if (extra.length === 0) return route
  return {
    ...route,
    stops: [...route.stops, ...extra].map((s, i) => ({ ...s, order: i + 1 })),
  }
}
