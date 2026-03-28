import type { TourRoadRoute, TourRoadStop, TourRoadStopType } from '../types/tourTypes'

const STOP_TYPES: TourRoadStopType[] = ['food', 'toilet', 'photo', 'rest', 'waypoint']

function normalizeStopType(raw: unknown): TourRoadStopType {
  const s = String(raw || '').toLowerCase().trim()
  if (STOP_TYPES.includes(s as TourRoadStopType)) return s as TourRoadStopType
  if (/еда|кафе|ресторан|обед|завтрак|поесть|meal|food|cafe/i.test(s)) return 'food'
  if (/туалет|санитар|wc|restroom|toilet/i.test(s)) return 'toilet'
  if (/фото|вид|смотров|view|photo/i.test(s)) return 'photo'
  if (/отдых|перерыв|стоянк|rest|break|pause/i.test(s)) return 'rest'
  return 'waypoint'
}

function num(v: unknown): number | undefined {
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

/**
 * Приводит ответ ИИ к TourRoadRoute или null.
 */
export function normalizeTourRoadRoute(json: Record<string, unknown> | null): TourRoadRoute | null {
  if (!json || typeof json !== 'object') return null
  const rawStops = json.stops
  if (!Array.isArray(rawStops) || rawStops.length === 0) return null

  const stops: TourRoadStop[] = rawStops.map((item, i) => {
    const row = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
    const order = num(row.order) ?? i + 1
    const name = String(row.name || row.place || row.title || `Точка ${i + 1}`).trim() || `Точка ${i + 1}`
    const lat = num(row.lat ?? row.latitude)
    const lng = num(row.lng ?? row.lon ?? row.longitude)
    const arrivalTime = String(row.arrivalTime || row.arrive || '').trim() || undefined
    const departureTime = String(row.departureTime || row.depart || row.leave || '').trim() || undefined
    const comment = String(row.comment || row.note || row.description || '').trim() || undefined
    const legMinutesFromPrevious = num(row.legMinutesFromPrevious ?? row.legMinutes ?? row.driveMinutes)
    return {
      order,
      name,
      lat,
      lng,
      arrivalTime,
      departureTime,
      stopType: normalizeStopType(row.stopType ?? row.type),
      comment,
      legMinutesFromPrevious: i === 0 ? legMinutesFromPrevious ?? 0 : legMinutesFromPrevious,
    }
  })

  stops.sort((a, b) => a.order - b.order)

  const summary = String(json.summary || '').trim() || undefined
  const totalTravelMinutes = num(json.totalTravelMinutes ?? json.totalDriveMinutes)

  return {
    summary,
    totalTravelMinutes,
    stops,
  }
}
