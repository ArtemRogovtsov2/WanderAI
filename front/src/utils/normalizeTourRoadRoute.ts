import type {
  TourRoadLeg,
  TourRoadOvernight,
  TourRoadRoute,
  TourRoadStop,
  TourRoadStopType,
} from '../types/tourTypes'

const STOP_TYPES: TourRoadStopType[] = [
  'food',
  'toilet',
  'photo',
  'rest',
  'waypoint',
  'fuel',
  'lodging',
]

function normalizeStopType(raw: unknown): TourRoadStopType {
  const s = String(raw || '').toLowerCase().trim()
  if (STOP_TYPES.includes(s as TourRoadStopType)) return s as TourRoadStopType
  if (/еда|кафе|ресторан|обед|завтрак|поесть|meal|food|cafe/i.test(s)) return 'food'
  if (/туалет|санитар|wc|restroom|toilet/i.test(s)) return 'toilet'
  if (/фото|вид|смотров|view|photo/i.test(s)) return 'photo'
  if (/отдых|перерыв|стоянк|rest|break|pause/i.test(s)) return 'rest'
  if (/заправ|бенз|азс|fuel|gas|petrol|station/i.test(s)) return 'fuel'
  if (/ночл|ночёв|гостин|хостел|лодж|лодг|lodg|overnight|hotel|stay/i.test(s)) return 'lodging'
  return 'waypoint'
}

function num(v: unknown): number | undefined {
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

function normalizeOvernight(raw: unknown): TourRoadOvernight | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const row = raw as Record<string, unknown>
  const name = String(row.name || row.place || row.title || '').trim()
  if (!name) return undefined
  return {
    name,
    lat: num(row.lat ?? row.latitude),
    lng: num(row.lng ?? row.lon ?? row.longitude),
    comment: String(row.comment || row.note || '').trim() || undefined,
  }
}

function normalizeOneStop(
  item: unknown,
  indexInList: number,
  globalOrder: number,
  dayIndex?: number
): TourRoadStop {
  const row = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
  const order = num(row.order) ?? globalOrder
  const name = String(row.name || row.place || row.title || `Точка ${indexInList + 1}`).trim() || `Точка ${indexInList + 1}`
  const lat = num(row.lat ?? row.latitude)
  const lng = num(row.lng ?? row.lon ?? row.longitude)
  const arrivalTime = String(row.arrivalTime || row.arrive || '').trim() || undefined
  const departureTime = String(row.departureTime || row.depart || row.leave || '').trim() || undefined
  const comment = String(row.comment || row.note || row.description || '').trim() || undefined
  const legMinutesFromPrevious = num(row.legMinutesFromPrevious ?? row.legMinutes ?? row.driveMinutes)
  const di = num(row.dayIndex ?? row.day) ?? dayIndex
  return {
    order,
    name,
    lat,
    lng,
    arrivalTime,
    departureTime,
    stopType: normalizeStopType(row.stopType ?? row.type),
    comment,
    legMinutesFromPrevious: indexInList === 0 ? legMinutesFromPrevious ?? 0 : legMinutesFromPrevious,
    dayIndex: di,
  }
}

/**
 * Нормализует массив legs (многодневный маршрут).
 */
export function normalizeRoadLegs(raw: unknown): TourRoadLeg[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null
  const legs: TourRoadLeg[] = []
  for (let li = 0; li < raw.length; li++) {
    const item = raw[li]
    if (!item || typeof item !== 'object') continue
    const row = item as Record<string, unknown>
    const day = num(row.day) ?? li + 1
    const title = String(row.title || row.dayTitle || '').trim() || undefined
    const summary = String(row.summary || row.daySummary || '').trim() || undefined
    const rawStops = row.stops
    if (!Array.isArray(rawStops) || rawStops.length === 0) continue
    const stops: TourRoadStop[] = rawStops.map((s, i) => normalizeOneStop(s, i, 0, day))
    if (stops.length === 0) continue
    const overnight =
      normalizeOvernight(row.overnight) ??
      (row.overnight === undefined && row.lodging ? normalizeOvernight(row.lodging) : undefined)
    legs.push({ day, title, summary, overnight, stops })
  }
  return legs.length > 0 ? legs : null
}

/**
 * Склеивает legs в один плоский список с последовательными order и dayIndex.
 */
function flattenLegsToStops(legs: TourRoadLeg[]): TourRoadStop[] {
  const out: TourRoadStop[] = []
  let o = 1
  for (const leg of legs) {
    const day = leg.day
    for (let i = 0; i < leg.stops.length; i++) {
      const st = leg.stops[i]
      out.push({ ...st, order: o, dayIndex: st.dayIndex ?? day })
      o += 1
    }
  }
  return out
}

/**
 * Приводит ответ ИИ к TourRoadRoute или null.
 * Поддержка: плоский `stops` или `legs` (многодневный); обратная совместимость со старым JSON.
 */
export function normalizeTourRoadRoute(json: Record<string, unknown> | null): TourRoadRoute | null {
  if (!json || typeof json !== 'object') return null

  const summary = String(json.summary || '').trim() || undefined
  const totalTravelMinutes = num(json.totalTravelMinutes ?? json.totalDriveMinutes)

  const legsFromJson = normalizeRoadLegs(json.legs)
  let legs: TourRoadLeg[] | undefined
  let stops: TourRoadStop[]

  if (legsFromJson) {
    legs = legsFromJson
    for (const leg of legs) {
      let o = 1
      leg.stops = leg.stops.map((s) => ({ ...s, order: o++, dayIndex: s.dayIndex ?? leg.day }))
    }
    stops = flattenLegsToStops(legs)
  } else {
    const rawStops = json.stops
    if (!Array.isArray(rawStops) || rawStops.length === 0) return null
    stops = rawStops.map((item, i) => normalizeOneStop(item, i, i + 1, undefined))
    stops.sort((a, b) => a.order - b.order)
  }

  if (stops.length === 0) return null

  return {
    summary,
    totalTravelMinutes,
    stops,
    legs,
  }
}